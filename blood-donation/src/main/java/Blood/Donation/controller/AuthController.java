package Blood.Donation.controller;

import Blood.Donation.dto.AuthDtos.ChangePasswordRequest;
import Blood.Donation.dto.AuthDtos.LoginRequest;
import Blood.Donation.dto.AuthDtos.LoginResponse;
import Blood.Donation.dto.AuthDtos.RegisterRequest;
import Blood.Donation.dto.AuthDtos.UserDto;
import Blood.Donation.dto.CommonDtos.MessageResponse;
import Blood.Donation.dto.OtpDtos.OtpRequest;
import Blood.Donation.dto.OtpDtos.OtpRequestResponse;
import Blood.Donation.dto.OtpDtos.OtpVerifyRequest;
import Blood.Donation.service.AuthService;
import Blood.Donation.service.PasswordlessAuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final PasswordlessAuthService passwordlessAuthService;

    public AuthController(AuthService authService, PasswordlessAuthService passwordlessAuthService) {
        this.authService = authService;
        this.passwordlessAuthService = passwordlessAuthService;
    }

    /** Step 1 of passwordless sign-in: email a one-time code (generic response). */
    @PostMapping("/otp/request")
    public OtpRequestResponse requestCode(@Valid @RequestBody OtpRequest request) {
        return passwordlessAuthService.request(request);
    }

    /** Step 2: verify the single-use code and receive a normal bearer session. */
    @PostMapping("/otp/verify")
    public LoginResponse verifyCode(@Valid @RequestBody OtpVerifyRequest request) {
        return passwordlessAuthService.verify(request);
    }

    @PostMapping("/register")
    public ResponseEntity<UserDto> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/logout")
    public MessageResponse logout() {
        authService.logout();
        return new MessageResponse("Logged out. The token has been revoked.");
    }

    @GetMapping("/me")
    public UserDto me() {
        return authService.me();
    }

    @PostMapping("/change-password")
    public MessageResponse changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return new MessageResponse("Password updated.");
    }
}
