package Blood.Donation.repository;

import Blood.Donation.entity.DemoPayment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DemoPaymentRepository extends JpaRepository<DemoPayment, Long> {
    Page<DemoPayment> findByBloodBankId(Long bloodBankId, Pageable pageable);

    Page<DemoPayment> findByCreatedByUserId(Long createdByUserId, Pageable pageable);
}
