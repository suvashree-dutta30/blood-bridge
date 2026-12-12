package Blood.Donation.repository;

import Blood.Donation.entity.FacilityDirectory;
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
}
