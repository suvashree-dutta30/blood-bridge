package Blood.Donation.dto;

import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.VerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class BloodBankDtos {
    private BloodBankDtos() {}

    public record BloodBankDto(Long id, Long userId, String name, String code, OwnershipType ownershipType,
                               String address, String city, String district, String state, Double latitude, Double longitude,
                               String contactPhone, String contactEmail, VerificationStatus verificationStatus,
                               LocalDateTime createdAt) {}

    /** Null fields are ignored: this is a PATCH-style update. ownershipType is immutable. */
    public record BloodBankUpdateRequest(@Size(max = 200) String name, String address, String city,
                                         String district, String state, Double latitude, Double longitude,
                                         String contactPhone, String contactEmail) {}

    public record VerificationRequest(@NotNull VerificationStatus status, String note) {}
}
