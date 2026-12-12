package Blood.Donation.service;

import Blood.Donation.dto.DocumentDtos.DocumentDto;
import Blood.Donation.entity.BloodRequest;
import Blood.Donation.entity.Document;
import Blood.Donation.entity.DocumentType;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.BloodRequestRepository;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.DocumentRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Private document store: generated filenames, validated types and owner-only access. */
@Service
public class DocumentService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "png", "jpg", "jpeg");

    private final DocumentRepository documentRepository;
    private final BloodRequestRepository requestRepository;
    private final BloodBankRepository bankRepository;
    private final CurrentUser currentUser;

    @Value("${app.uploads.dir}")
    private String uploadDir;

    @Value("${app.uploads.max-bytes}")
    private long maxBytes;

    public DocumentService(DocumentRepository documentRepository, BloodRequestRepository requestRepository,
                           BloodBankRepository bankRepository, CurrentUser currentUser) {
        this.documentRepository = documentRepository;
        this.requestRepository = requestRepository;
        this.bankRepository = bankRepository;
        this.currentUser = currentUser;
    }

    @Transactional
    public DocumentDto upload(MultipartFile file, DocumentType type, Long relatedRequestId) {
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("No file was uploaded.");
        }
        if (file.getSize() > maxBytes) {
            throw new InvalidRequestException("File is larger than the allowed "
                    + (maxBytes / 1024 / 1024) + " MB.");
        }
        String cleanOriginal = cleanName(file.getOriginalFilename());
        String extension = extensionOf(cleanOriginal);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new InvalidRequestException("Only PDF, PNG, JPG and JPEG files are accepted.");
        }
        verifySignature(file, extension);

        if (relatedRequestId != null) {
            BloodRequest request = requestRepository.findById(relatedRequestId)
                    .orElseThrow(() -> new ResourceNotFoundException("Blood request not found."));
            if (!canAccess(request, currentUser.require())) {
                throw new ForbiddenAccessException("You cannot attach a document to this request.");
            }
        }

        String storedName = UUID.randomUUID() + "." + extension;
        try {
            Path directory = Path.of(uploadDir).toAbsolutePath().normalize();
            Files.createDirectories(directory);
            Path target = directory.resolve(storedName).normalize();
            if (!target.getParent().equals(directory)) {
                throw new InvalidRequestException("Invalid upload path.");
            }
            try (InputStream in = file.getInputStream();
                 var out = Files.newOutputStream(target, StandardOpenOption.CREATE_NEW)) {
                in.transferTo(out);
            }
        } catch (IOException e) {
            throw new IllegalStateException("Could not store the uploaded file.", e);
        }

        Document document = new Document();
        User owner = currentUser.require();
        document.setOwner(owner);
        document.setRelatedRequestId(relatedRequestId);
        document.setDocumentType(type);
        document.setOriginalFilename(cleanOriginal);
        document.setStoredFilename(storedName);
        document.setContentType(file.getContentType() == null ? "application/octet-stream" : file.getContentType());
        document.setSize(file.getSize());
        document = documentRepository.save(document);
        return toDto(document);
    }

    @Transactional(readOnly = true)
    public Page<DocumentDto> myDocuments(Pageable pageable) {
        User user = currentUser.require();
        return documentRepository.findByOwnerId(user.getId(), pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public java.util.List<DocumentDto> forRequest(Long requestId) {
        BloodRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found."));
        if (!canAccess(request, currentUser.require())) {
            throw new ForbiddenAccessException("You cannot view documents for this request.");
        }
        return documentRepository.findByRelatedRequestId(requestId).stream().map(this::toDto).toList();
    }

    /** Returns the private file; the caller must have passed canAccess(). */
    @Transactional(readOnly = true)
    public Resource download(Long id) {
        Document document = find(id);
        requireAccess(document);
        Path path = Path.of(uploadDir).toAbsolutePath().normalize().resolve(document.getStoredFilename());
        if (!Files.exists(path)) {
            throw new ResourceNotFoundException("Document file is missing.");
        }
        return new FileSystemResource(path);
    }

    @Transactional
    public void delete(Long id) {
        Document document = find(id);
        User user = currentUser.require();
        if (user.getRole() != Role.ADMIN && !Objects.equals(document.getOwner().getId(), user.getId())) {
            throw new ForbiddenAccessException("Only the owner or an administrator can delete a document.");
        }
        Path path = Path.of(uploadDir).toAbsolutePath().normalize().resolve(document.getStoredFilename());
        documentRepository.delete(document);
        try {
            Files.deleteIfExists(path);
        } catch (IOException e) {
            // Metadata is already gone; log via exception message to the global handler.
            throw new IllegalStateException("Could not remove the stored file.", e);
        }
    }

    public String safeDisplayName(Long id) {
        return cleanName(find(id).getOriginalFilename());
    }

    private void requireAccess(Document document) {
        User user = currentUser.require();
        if (Objects.equals(document.getOwner().getId(), user.getId()) || user.getRole() == Role.ADMIN) return;
        if (document.getRelatedRequestId() != null) {
            BloodRequest request = requestRepository.findById(document.getRelatedRequestId()).orElse(null);
            if (request != null && canAccess(request, user)) return;
        }
        throw new ForbiddenAccessException("This document is private.");
    }

    private boolean canAccess(BloodRequest request, User user) {
        if (user.getRole() == Role.ADMIN) return true;
        if (Objects.equals(request.getRequester().getId(), user.getId())) return true;
        if (user.getRole().isBloodBank() && request.getAssignedBloodBank() != null) {
            return bankRepository.findByUserId(user.getId())
                    .map(bank -> bank.getId().equals(request.getAssignedBloodBank().getId()))
                    .orElse(false);
        }
        return false;
    }

    private String cleanName(String name) {
        if (name == null || name.isBlank()) return "document";
        String base = name.replace('\\', '/');
        base = base.substring(base.lastIndexOf('/') + 1);
        base = base.replaceAll("[^a-zA-Z0-9._-]", "_");
        if (base.length() > 150) base = base.substring(base.length() - 150);
        return base;
    }

    private String extensionOf(String name) {
        int dot = name.lastIndexOf('.');
        return dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    /** Checks a few magic bytes so a renamed .exe cannot be accepted as a PDF. */
    private void verifySignature(MultipartFile file, String extension) {
        try (InputStream in = file.getInputStream()) {
            byte[] head = new byte[8];
            int read = in.read(head);
            if (read < 4) throw new InvalidRequestException("The file is empty or too short.");
            boolean ok = switch (extension) {
                case "pdf" -> head[0] == '%' && head[1] == 'P' && head[2] == 'D' && head[3] == 'F';
                case "png" -> read >= 8 && (head[0] & 0xff) == 0x89 && head[1] == 'P'
                        && head[2] == 'N' && head[3] == 'G';
                case "jpg", "jpeg" -> (head[0] & 0xff) == 0xFF && (head[1] & 0xff) == 0xD8
                        && (head[2] & 0xff) == 0xFF;
                default -> false;
            };
            if (!ok) throw new InvalidRequestException("File content does not match its extension.");
        } catch (IOException e) {
            throw new IllegalStateException("Could not read the uploaded file.", e);
        }
    }

    private Document find(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));
    }

    private DocumentDto toDto(Document d) {
        return new DocumentDto(d.getId(), d.getOwner().getId(), d.getRelatedRequestId(), d.getDocumentType(),
                d.getOriginalFilename(), d.getContentType(), d.getSize(), d.getUploadedAt());
    }
}
