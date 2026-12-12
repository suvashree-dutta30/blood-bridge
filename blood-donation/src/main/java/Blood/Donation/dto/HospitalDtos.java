package Blood.Donation.dto;

import Blood.Donation.entity.VerificationStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class HospitalDtos {
    private HospitalDtos() {}

    public record HospitalDto(Long id, Long userId, String name, String registrationNumber, String address,
                              String city, String district, String state, Double latitude, Double longitude, String contactPhone,
                              String contactEmail, Integer beds, VerificationStatus verificationStatus,
                              LocalDateTime createdAt) {}

    /** Null fields are ignored: this is a PATCH-style update. */
    public record HospitalUpdateRequest(@Size(max = 200) String name, String registrationNumber,
                                        String address, String city, String district, String state, Double latitude,
                                        Double longitude, String contactPhone, String contactEmail,
                                        @Min(0) Integer beds) {}

    public record VerificationRequest(@NotNull VerificationStatus status, String note) {}
}
