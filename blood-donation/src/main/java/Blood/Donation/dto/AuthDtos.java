package Blood.Donation.dto;

import Blood.Donation.entity.AccountStatus;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class AuthDtos {
    private AuthDtos() {}

    /**
     * One request handles all roles. Institution/profile fields are optional
     * unless the chosen role requires them (checked in AuthService).
     */
    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank String password,
            @NotBlank String fullName,
            String phone,
            @NotNull Role role,
            Integer age,
            BloodGroup bloodGroup,
            String location,
            Double latitude,
            Double longitude,
            String institutionName,
            String registrationNumber,
            String address,
            String city,
            String state,
            String contactPhone,
            String contactEmail,
            OwnershipType ownershipType,
            Integer beds,
            String district,
            String confirmPassword) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    /** accessToken is shown once. Store it in memory / secure storage, never in logs. */
    public record LoginResponse(String accessToken, String tokenType, long expiresInSeconds, UserDto user) {}

    /** Safe user projection: passwordHash and other internals are never included. */
    public record UserDto(Long id, String email, String fullName, String phone, Role role,
                          AccountStatus accountStatus, Long linkedEntityId, LocalDateTime createdAt) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    public record UpdateAccountStatusRequest(@NotNull AccountStatus status) {}
}
