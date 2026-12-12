package Blood.Donation.repository;

import Blood.Donation.entity.BloodRequest;
import Blood.Donation.entity.RequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BloodRequestRepository extends JpaRepository<BloodRequest, Long> {

    /** Used by approval/claim operations so the same request cannot be processed twice. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from BloodRequest r where r.id = :id")
    Optional<BloodRequest> findByIdForUpdate(@Param("id") Long id);

    /** The DSA queue reads all open requests from MySQL, ordered in Java. */
    @Query("select r from BloodRequest r where r.status in :statuses")
    List<BloodRequest> findByStatusIn(@Param("statuses") List<RequestStatus> statuses);

    Page<BloodRequest> findByRequesterId(Long requesterId, Pageable pageable);

    Page<BloodRequest> findByAssignedBloodBankId(Long bloodBankId, Pageable pageable);

    Page<BloodRequest> findByStatusAndAssignedBloodBankIsNull(RequestStatus status, Pageable pageable);

    Page<BloodRequest> findByAssignedBloodBankIdAndStatus(Long bloodBankId, RequestStatus status,
                                                          Pageable pageable);

    @Query("select r from BloodRequest r where (:requesterId is null or r.requester.id = :requesterId) "
            + "and (:status is null or r.status = :status)")
    Page<BloodRequest> search(@Param("requesterId") Long requesterId,
                              @Param("status") RequestStatus status,
                              Pageable pageable);
}
