package Blood.Donation.repository;

import Blood.Donation.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    Page<Notification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId, Pageable pageable);

    boolean existsByRecipientIdAndTypeAndMessage(Long recipientId, Blood.Donation.entity.NotificationType type,
                                                  String message);

    long countByRecipientIdAndReadFalse(Long recipientId);
}
