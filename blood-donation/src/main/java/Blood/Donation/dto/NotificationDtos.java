package Blood.Donation.dto;

import Blood.Donation.entity.NotificationType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class NotificationDtos {
    private NotificationDtos() {}

    public record NotificationDto(Long id, NotificationType type, String message, Long relatedRequestId,
                                  boolean read, LocalDateTime createdAt) {}

    /** Admin/utility endpoint; normal application events are created by services. */
    public record NotificationCreateRequest(@NotNull NotificationType type,
                                            @NotBlank @Size(max = 1000) String message,
                                            Long relatedRequestId, Long recipientUserId) {}

    public record UnreadCountDto(long unreadCount) {}
}
