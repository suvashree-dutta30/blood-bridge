package Blood.Donation.controller;

import Blood.Donation.dto.DocumentDtos.DocumentDto;
import Blood.Donation.entity.DocumentType;
import Blood.Donation.service.DocumentService;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentDto> upload(@RequestPart("file") MultipartFile file,
                                              @RequestParam DocumentType documentType,
                                              @RequestParam(required = false) Long relatedRequestId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.upload(file, documentType, relatedRequestId));
    }

    @GetMapping
    public Page<DocumentDto> mine(@PageableDefault(size = 20, sort = "uploadedAt",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return documentService.myDocuments(pageable);
    }

    @GetMapping("/request/{requestId}")
    public List<DocumentDto> forRequest(@PathVariable Long requestId) {
        return documentService.forRequest(requestId);
    }

    /** Private download: access is checked by the service, never a public static route. */
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Resource resource = documentService.download(id);
        String displayName = documentService.safeDisplayName(id).replace("\"", "");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + displayName + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(resource);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        documentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
