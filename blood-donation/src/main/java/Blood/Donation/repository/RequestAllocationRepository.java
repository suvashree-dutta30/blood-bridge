package Blood.Donation.repository;

import Blood.Donation.entity.RequestAllocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequestAllocationRepository extends JpaRepository<RequestAllocation, Long> {
    List<RequestAllocation> findByBloodRequestId(Long requestId);
}
