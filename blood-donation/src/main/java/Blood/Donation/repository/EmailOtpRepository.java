package Blood.Donation.repository;

import Blood.Donation.entity.EmailOtp;
import Blood.Donation.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    List<EmailOtp> findByEmailIgnoreCaseAndRoleAndConsumedFalseOrderByCreatedAtDesc(String email, Role role);

    long countByEmailIgnoreCaseAndCreatedAtAfter(String email, LocalDateTime since);
}
