package Blood.Donation.repository;

import Blood.Donation.entity.FacilityDirectory;
import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for public facility directory records.
 * Provides safe lookup methods for duplicate detection during import.
 */
@Repository
public interface FacilityDirectoryRepository extends JpaRepository<FacilityDirectory, Long> {

    /**
     * Find an existing directory record by source and source record ID.
     * Used to detect duplicates during import.
     */
    Optional<FacilityDirectory> findByDataSourceAndSourceRecordId(
            @Param("dataSource") String dataSource,
            @Param("sourceRecordId") String sourceRecordId);

    /**
     * Find directory records by normalised name, address and state.
     * Case-insensitive match for duplicate detection.
     */
    List<FacilityDirectory> findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
            @Param("name") String name,
            @Param("address") String address,
            @Param("state") String state);

    /**
     * Find directory records by normalised name, city and state.
     * Case-insensitive match for duplicate detection when address is missing.
     */
    List<FacilityDirectory> findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(
            @Param("name") String name,
            @Param("city") String city,
            @Param("state") String state);

    /**
     * Find directory records by normalised name, district and state.
     * Case-insensitive match for possible-duplicate review when address is missing.
     */
    List<FacilityDirectory> findByNameIgnoreCaseAndDistrictIgnoreCaseAndStateIgnoreCase(
            @Param("name") String name,
            @Param("district") String district,
            @Param("state") String state);

    /**
     * Find all directory records with a given verification status.
     */
    List<FacilityDirectory> findByVerificationStatus(
            @Param("status") VerificationStatus status);

    /**
     * Find all APPROVED directory records, paginated.
     */
    Page<FacilityDirectory> findByVerificationStatus(
            @Param("status") VerificationStatus status, Pageable pageable);

    /**
     * Count of APPROVED directory records.
     */
    Long countByVerificationStatus(
            @Param("status") VerificationStatus status);

    /**
     * Public directory listing: every non-rejected record (APPROVED and PENDING)
     * with optional type, status, district and name filters. No user or patient data.
     */
    @Query("select f from FacilityDirectory f "
            + "where f.verificationStatus <> Blood.Donation.entity.VerificationStatus.REJECTED "
            + "and (:type is null or f.facilityType = :type) "
            + "and (:status is null or f.verificationStatus = :status) "
            + "and (:district is null or lower(f.district) = lower(:district)) "
            + "and (:q is null or lower(f.name) like lower(concat('%', :q, '%')))")
    Page<FacilityDirectory> searchPublic(@Param("type") FacilityType type,
                                         @Param("status") VerificationStatus status,
                                         @Param("district") String district,
                                         @Param("q") String q,
                                         Pageable pageable);

    /** Counts per facility type and verification status (aggregate only). */
    @Query("select f.facilityType, f.verificationStatus, count(f) from FacilityDirectory f "
            + "group by f.facilityType, f.verificationStatus")
    List<Object[]> countByTypeAndStatus();

    /** Non-rejected records per district (aggregate only). */
    @Query("select f.district, count(f) from FacilityDirectory f "
            + "where f.verificationStatus <> Blood.Donation.entity.VerificationStatus.REJECTED "
            + "group by f.district order by count(f) desc")
    List<Object[]> countByDistrict();

    /** Non-rejected records per district and facility type (aggregate only). */
    @Query("select f.district, f.facilityType, count(f) from FacilityDirectory f "
            + "where f.verificationStatus <> Blood.Donation.entity.VerificationStatus.REJECTED "
            + "group by f.district, f.facilityType")
    List<Object[]> countByDistrictAndType();
}
