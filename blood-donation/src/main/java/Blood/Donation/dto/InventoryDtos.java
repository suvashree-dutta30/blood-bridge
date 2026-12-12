package Blood.Donation.dto;

import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.InventoryStatus;
import Blood.Donation.entity.InventoryTransactionType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class InventoryDtos {
    private InventoryDtos() {}

    /**
     * Public aggregate availability: totals only. It never includes facility
     * names, locations, batch numbers, clinical notes or patient information.
     */
    public record PublicAvailabilityDto(int totalAvailableUnits,
                                        java.util.Map<String, Integer> byBloodGroup,
                                        LocalDateTime asOf) {}

    /** Shared view of reported stock. AvailableUnits is NOT a clinical release. */
    public record InventoryDto(Long id, Long bloodBankId, String bloodBankName, String bankType,
                               BloodGroup bloodGroup, BloodComponent component, String batchNumber,
                               int totalUnits, int availableUnits, int reservedUnits,
                               LocalDate collectionDate, LocalDate expiryDate, InventoryStatus status,
                               LocalDateTime lastUpdated, String clinicalReleaseNote) {}

    public record InventoryCreateRequest(@NotNull BloodGroup bloodGroup, @NotNull BloodComponent component,
                                         @NotBlank @Size(max = 60) String batchNumber,
                                         @Min(1) int units, LocalDate collectionDate, LocalDate expiryDate,
                                         @Size(max = 300) String clinicalReleaseNote) {}

    /**
     * Adjust available units by a signed delta, e.g. +10 or -3.
     * The service rejects a result below zero or above total minus reserved.
     */
    public record InventoryAdjustRequest(@NotNull Integer unitsDelta, @NotBlank String reason,
                                         InventoryStatus status, LocalDate expiryDate,
                                         @Size(max = 300) String clinicalReleaseNote) {}

    public record DonationRequest(@NotBlank @Size(max = 200) String donorName,
                                  @NotNull BloodGroup bloodGroup, @NotNull BloodComponent component,
                                  @Min(1) int units, @NotNull LocalDate donationDate,
                                  @Size(max = 500) String notes) {}

    public record DonationDto(Long id, Long bloodBankId, String donorName, BloodGroup bloodGroup,
                              BloodComponent component, int units, LocalDate donationDate,
                              String notes, LocalDateTime createdAt) {}

    public record InventoryTransactionDto(Long id, Long inventoryItemId, Long bloodBankId,
                                          InventoryTransactionType type, int unitsDelta, String reason,
                                          String performedBy, LocalDateTime createdAt) {}
}
