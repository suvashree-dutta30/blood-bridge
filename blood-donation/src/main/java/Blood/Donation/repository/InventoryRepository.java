package Blood.Donation.repository;

import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.InventoryItem;
import Blood.Donation.entity.InventoryStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {

    /** Pessimistic write lock: only one transaction may update this batch at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from InventoryItem i where i.id = :id")
    Optional<InventoryItem> findByIdForUpdate(@Param("id") Long id);

    List<InventoryItem> findByBloodBankIdOrderByExpiryDateAsc(Long bloodBankId);

    Page<InventoryItem> findByBloodBankId(Long bloodBankId, Pageable pageable);

    List<InventoryItem> findByBloodBankIdAndBloodGroupAndComponentAndStatus(
            Long bloodBankId, BloodGroup bloodGroup, BloodComponent component, InventoryStatus status);

    @Query("select i from InventoryItem i where i.bloodGroup = :group and i.component = :component "
            + "and i.status = :status and i.availableUnits > 0")
    List<InventoryItem> findMatchingAvailable(
            @Param("group") BloodGroup group,
            @Param("component") BloodComponent component,
            @Param("status") InventoryStatus status);

    /** Shared read-only view: filters are optional, pagination stays in SQL. */
    @Query("select i from InventoryItem i where (:group is null or i.bloodGroup = :group) "
            + "and (:component is null or i.component = :component) "
            + "and (:minUnits is null or i.availableUnits >= :minUnits)")
    Page<InventoryItem> findShared(@Param("group") BloodGroup group,
                                   @Param("component") BloodComponent component,
                                   @Param("minUnits") Integer minUnits,
                                   Pageable pageable);

    /**
     * Public aggregate only: available units per blood group across all banks.
     * Returns no facility, batch, note or patient data.
     */
    @Query("select i.bloodGroup, coalesce(sum(i.availableUnits), 0) from InventoryItem i "
            + "where i.availableUnits > 0 group by i.bloodGroup")
    List<Object[]> sumAvailableUnitsByBloodGroup();
}
