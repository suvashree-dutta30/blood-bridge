package Blood.Donation.controller;

import Blood.Donation.dto.CommonDtos.MessageResponse;
import Blood.Donation.dto.NotificationDtos.NotificationCreateRequest;
import Blood.Donation.dto.NotificationDtos.NotificationDto;
import Blood.Donation.dto.NotificationDtos.UnreadCountDto;
import Blood.Donation.service.NotificationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public Page<NotificationDto> mine(@PageableDefault(size = 20, sort = "createdAt",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return notificationService.myNotifications(pageable);
    }

    @GetMapping("/unread-count")
    public UnreadCountDto unreadCount() {
        return notificationService.unreadCount();
    }

    @PostMapping
    public ResponseEntity<NotificationDto> create(@Valid @RequestBody NotificationCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.create(request));
    }

    @PatchMapping("/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        return notificationService.markRead(id);
    }

    @PostMapping("/read-all")
    public MessageResponse markAllRead() {
        int count = notificationService.markAllRead();
        return new MessageResponse(count + " notification(s) marked as read.");
    }
}
