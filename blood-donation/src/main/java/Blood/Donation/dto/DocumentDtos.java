package Blood.Donation.dto;

import Blood.Donation.entity.DocumentType;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public final class DocumentDtos {
    private DocumentDtos() {}

    /** originalFilename is the cleaned display name; storedFilename is server-generated. */
    public record DocumentDto(Long id, Long ownerId, Long relatedRequestId, DocumentType documentType,
                              String originalFilename, String contentType, long size,
                              LocalDateTime uploadedAt) {}
}
