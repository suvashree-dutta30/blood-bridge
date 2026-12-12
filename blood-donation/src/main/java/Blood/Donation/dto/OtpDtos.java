package Blood.Donation.dto;

import Blood.Donation.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class OtpDtos {
    private OtpDtos() {}

    /** Request a one-time code for passwordless sign-in. */
    public record OtpRequest(@NotBlank @Email String email, @NotNull Role role) {}

    /**
     * Generic response. It does not reveal whether the email exists.
     * devCode is null unless the server explicitly enables the local-only
     * development mode (never enabled in production).
     */
    public record OtpRequestResponse(String message, String devCode) {}

    /** Verify the code and create a normal bearer session. */
    public record OtpVerifyRequest(@NotBlank @Email String email, @NotNull Role role,
                                   @NotBlank @Size(min = 6, max = 6) String code) {}
}
