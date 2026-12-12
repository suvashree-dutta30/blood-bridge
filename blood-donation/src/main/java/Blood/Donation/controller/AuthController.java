package Blood.Donation.controller;

import Blood.Donation.dto.AuthDtos.ChangePasswordRequest;
import Blood.Donation.dto.AuthDtos.LoginRequest;
import Blood.Donation.dto.AuthDtos.LoginResponse;
import Blood.Donation.dto.AuthDtos.RegisterRequest;
import Blood.Donation.dto.AuthDtos.UserDto;
import Blood.Donation.dto.CommonDtos.MessageResponse;
import Blood.Donation.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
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
