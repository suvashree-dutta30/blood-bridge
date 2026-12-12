package Blood.Donation.dto;

import Blood.Donation.entity.BloodGroup;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class PatientDtos {
    private PatientDtos() {}

    public record PatientDto(Long id, Long userId, String fullName, Integer age, BloodGroup bloodGroup,
                             String phone, String email, String location, Double latitude, Double longitude,
                             String preferredHospital, boolean active, LocalDateTime createdAt) {}

    public record PatientCreateRequest(
            @NotBlank @Size(max = 200) String fullName,
            @Min(0) @Max(120) Integer age,
            BloodGroup bloodGroup,
            @Size(max = 40) String phone,
            @Email String email,
            @Size(max = 200) String location,
            Double latitude,
            Double longitude,
            @Size(max = 200) String preferredHospital) {}

    public record PatientUpdateRequest(String fullName, Integer age, BloodGroup bloodGroup, String phone,
                                       String email, String location, Double latitude, Double longitude,
                                       String preferredHospital, Boolean active) {}
}
