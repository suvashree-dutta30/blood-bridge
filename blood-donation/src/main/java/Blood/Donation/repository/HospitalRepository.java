package Blood.Donation.repository;

import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HospitalRepository extends JpaRepository<Hospital, Long> {
    Optional<Hospital> findByUserId(Long userId);

    Optional<Hospital> findByRegistrationNumber(String registrationNumber);

    List<Hospital> findByVerificationStatus(VerificationStatus verificationStatus);

    Page<Hospital> findByVerificationStatus(VerificationStatus verificationStatus, Pageable pageable);

    Page<Hospital> findByCityContainingIgnoreCase(String city, Pageable pageable);

    Page<Hospital> findByCityContainingIgnoreCaseAndVerificationStatus(
            String city, VerificationStatus verificationStatus, Pageable pageable);
}
