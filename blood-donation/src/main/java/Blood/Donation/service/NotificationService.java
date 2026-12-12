package Blood.Donation.service;

import Blood.Donation.dto.NotificationDtos.NotificationCreateRequest;
import Blood.Donation.dto.NotificationDtos.NotificationDto;
import Blood.Donation.dto.NotificationDtos.UnreadCountDto;
import Blood.Donation.entity.Notification;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.NotificationRepository;
import Blood.Donation.repository.UserRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

/** Database-backed notifications. Designed so email/push can be added later. */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final CurrentUser currentUser;

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository, CurrentUser currentUser) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @Transactional
    public NotificationDto notify(User recipient, NotificationType type, String message, Long requestId) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage(message);
        notification.setRelatedRequestId(requestId);
        return toDto(notificationRepository.save(notification));
    }

    @Transactional
    public void notifyRole(Role role, NotificationType type, String message, Long requestId) {
        for (User user : userRepository.findByRole(role, Pageable.unpaged())) {
            notify(user, type, message, requestId);
        }
    }

    @Transactional
    public void notifyAdmins(NotificationType type, String message, Long requestId) {
        notifyRole(Role.ADMIN, type, message, requestId);
    }

    /** Create one in-app notification per administrator for the same event; no email claim. */
    @Transactional
    public void notifyAdminsOnce(NotificationType type, String message, Long requestId) {
        for (User user : userRepository.findByRole(Role.ADMIN, Pageable.unpaged())) {
            if (!notificationRepository.existsByRecipientIdAndTypeAndMessage(user.getId(), type, message)) {
                notify(user, type, message, requestId);
            }
        }
    }

    @Transactional(readOnly = true)
    public Page<NotificationDto> myNotifications(Pageable pageable) {
        User user = currentUser.require();
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(this::toDto);
    }

    @Transactional(readOnly = true)
    public UnreadCountDto unreadCount() {
        User user = currentUser.require();
        return new UnreadCountDto(notificationRepository.countByRecipientIdAndReadFalse(user.getId()));
    }

    @Transactional
    public NotificationDto markRead(Long id) {
        Notification notification = find(id);
        User user = currentUser.require();
        if (!Objects.equals(notification.getRecipient().getId(), user.getId())) {
            throw new ForbiddenAccessException("This notification belongs to another user.");
        }
        notification.setRead(true);
        return toDto(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllRead() {
        User user = currentUser.require();
        List<Notification> unread = notificationRepository.findAll().stream()
                .filter(n -> Objects.equals(n.getRecipient().getId(), user.getId()) && !n.isRead())
                .toList();
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
        return unread.size();
    }

    @Transactional
    public NotificationDto create(NotificationCreateRequest request) {
        currentUser.requireAdmin();
        User recipient = userRepository.findById(request.recipientUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Recipient account not found."));
        return notify(recipient, request.type(), request.message(), request.relatedRequestId());
    }

    private Notification find(Long id) {
        return notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
    }

    private NotificationDto toDto(Notification n) {
        return new NotificationDto(n.getId(), n.getType(), n.getMessage(), n.getRelatedRequestId(),
                n.isRead(), n.getCreatedAt());
    }
}
