package Blood.Donation.repository;

import Blood.Donation.entity.Donation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DonationRepository extends JpaRepository<Donation, Long> {
    Page<Donation> findByBloodBankId(Long bloodBankId, Pageable pageable);
}
