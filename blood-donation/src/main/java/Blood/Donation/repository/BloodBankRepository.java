package Blood.Donation.repository;

import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.OwnershipType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BloodBankRepository extends JpaRepository<BloodBank, Long> {
    Optional<BloodBank> findByUserId(Long userId);

    Optional<BloodBank> findByCode(String code);

    Page<BloodBank> findByOwnershipType(OwnershipType ownershipType, Pageable pageable);

    List<BloodBank> findByVerificationStatus(Blood.Donation.entity.VerificationStatus verificationStatus);

    List<BloodBank> findByOwnershipType(OwnershipType ownershipType);

    Page<BloodBank> findByCityContainingIgnoreCase(String city, Pageable pageable);

    @Query("select b from BloodBank b where (:ownership is null or b.ownershipType = :ownership) "
            + "and (:city is null or :city = '' or lower(b.city) like lower(concat('%', :city, '%')))")
    Page<BloodBank> findByFilters(@Param("ownership") OwnershipType ownership,
                                  @Param("city") String city, Pageable pageable);

    @Query("select b from BloodBank b where (:ownership is null or b.ownershipType = :ownership) "
            + "and (:city is null or :city = '' or lower(b.city) like lower(concat('%', :city, '%'))) "
            + "and b.verificationStatus = Blood.Donation.entity.VerificationStatus.APPROVED")
    Page<BloodBank> findApprovedByFilters(@Param("ownership") OwnershipType ownership,
                                          @Param("city") String city, Pageable pageable);
}
