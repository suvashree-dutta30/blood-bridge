package Blood.Donation.dto;

import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.VerificationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class FacilityDirectoryDtos {

    private FacilityDirectoryDtos() {}

    /**
     * Safe directory DTO for public consumers.
     * Includes source attribution so callers know the provenance of each record.
     */
    public record FacilityDirectoryDto(
            Long id,
            FacilityType facilityType,
            String name,
            String address,
            String city,
            String district,
            String state,
            Double latitude,
            Double longitude,
            String contactPhone,
            String contactEmail,
            String dataSource,
            String sourceRecordId,
            LocalDateTime importedAt,
            VerificationStatus verificationStatus,
            Long linkedHospitalId,
            Long linkedBloodBankId
    ) {}

    /** Aggregate status counts for one facility type. Never includes record details. */
    public record StatusCounts(long total, long verified, long pending) {}

    public record DistrictCount(String district, long count) {}

    /** Per-district split by facility type (aggregate only). */
    public record DistrictTypeCount(String district, long hospitals, long bloodBanks) {}

    /** Public aggregate summary of the directory: counts only, no facility details. */
    public record FacilityDirectorySummaryDto(StatusCounts hospitals, StatusCounts bloodBanks,
                                              java.util.List<DistrictCount> districts,
                                              java.util.List<DistrictTypeCount> districtBreakdown) {}

    /**
     * Request to create a directory record (internal use during import).
     */
    public record FacilityDirectoryCreateRequest(
            @NotNull FacilityType facilityType,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 300) String address,
            @Size(max = 100) String city,
            @Size(max = 100) String district,
            @Size(max = 100) String state,
            Double latitude,
            Double longitude,
            @Size(max = 40) String contactPhone,
            @Size(max = 190) String contactEmail,
            @NotBlank @Size(max = 50) String dataSource,
            @Size(max = 100) String sourceRecordId
    ) {}
}
