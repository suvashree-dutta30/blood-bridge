package Blood.Donation.service;

import Blood.Donation.dto.AuthDtos.LoginResponse;
import Blood.Donation.dto.OtpDtos.OtpRequest;
import Blood.Donation.dto.OtpDtos.OtpRequestResponse;
import Blood.Donation.dto.OtpDtos.OtpVerifyRequest;
import Blood.Donation.entity.EmailOtp;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.UnauthorizedAccessException;
import Blood.Donation.repository.EmailOtpRepository;
import Blood.Donation.repository.UserRepository;
import Blood.Donation.security.TokenHasher;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

/**
 * Passwordless email sign-in: a short-lived single-use code proves ownership of
 * the email address, then the normal bearer session is issued with the same
 * account-status and institutional-approval checks as password login.
 */
@Service
public class PasswordlessAuthService {

    private final UserRepository userRepository;
    private final EmailOtpRepository otpRepository;
    private final AuthService authService;
    private final VerificationMailService mailService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.auth.otp.ttl-minutes:10}")
    private long ttlMinutes;

    @Value("${app.auth.otp.max-attempts:5}")
    private int maxAttempts;

    @Value("${app.auth.otp.max-requests-per-window:3}")
    private int maxRequestsPerWindow;

    @Value("${app.auth.otp.request-window-minutes:15}")
    private long requestWindowMinutes;

    @Value("${app.auth.otp.dev-return-code:false}")
    private boolean devReturnCode;

    public PasswordlessAuthService(UserRepository userRepository, EmailOtpRepository otpRepository,
                                   AuthService authService, VerificationMailService mailService) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.authService = authService;
        this.mailService = mailService;
    }

    /**
     * Always returns a generic message so the endpoint cannot be used to probe
     * which emails are registered. A code is emailed only when the account
     * exists and matches the selected role.
     */
    @Transactional
    public OtpRequestResponse request(OtpRequest request) {
        String email = normaliseEmail(request.email());
        Role role = request.role();
        LocalDateTime now = LocalDateTime.now();

        if (otpRepository.countByEmailIgnoreCaseAndCreatedAtAfter(email, now.minusMinutes(requestWindowMinutes))
                >= maxRequestsPerWindow) {
            throw new InvalidRequestException("Too many verification requests. Try again later.");
        }
        if (!devReturnCode && !mailService.isConfigured()) {
            throw new InvalidRequestException("Email delivery is not configured on this server. Contact the administrator.");
        }

        String code = String.format(Locale.ROOT, "%06d", secureRandom.nextInt(1_000_000));
        EmailOtp otp = new EmailOtp();
        otp.setEmail(email);
        otp.setRole(role);
        otp.setCodeHash(TokenHasher.sha256(code));
        otp.setExpiresAt(now.plusMinutes(ttlMinutes));
        otpRepository.save(otp);

        if (!devReturnCode) {
            userRepository.findByEmailIgnoreCase(email)
                    .filter(user -> user.getRole() == role)
                    .ifPresent(user -> mailService.sendCode(email, code));
        }

        return new OtpRequestResponse(
                "If an account exists for that email and role, a verification code has been sent.",
                devReturnCode ? code : null);
    }

    /** Validates a single-use code and creates a normal bearer session. */
    @Transactional
    public LoginResponse verify(OtpVerifyRequest request) {
        String email = normaliseEmail(request.email());
        List<EmailOtp> codes = otpRepository
                .findByEmailIgnoreCaseAndRoleAndConsumedFalseOrderByCreatedAtDesc(email, request.role());
        if (codes.isEmpty()) {
            throw new UnauthorizedAccessException("Invalid or expired verification code.");
        }
        EmailOtp otp = codes.get(0);
        LocalDateTime now = LocalDateTime.now();

        if (otp.isExpired(now)) {
            otp.setConsumed(true);
            otpRepository.save(otp);
            throw new UnauthorizedAccessException("This verification code has expired. Request a new one.");
        }
        if (otp.getAttempts() >= maxAttempts) {
            throw new UnauthorizedAccessException("Too many attempts. Request a new verification code.");
        }
        otp.setAttempts(otp.getAttempts() + 1);

        boolean matches = MessageDigest.isEqual(
                TokenHasher.sha256(request.code()).getBytes(StandardCharsets.UTF_8),
                otp.getCodeHash().getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            otpRepository.save(otp);
            throw new UnauthorizedAccessException("Invalid or expired verification code.");
        }
        otp.setConsumed(true);
        otpRepository.save(otp);

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedAccessException("Invalid or expired verification code."));
        // The selected role must match the account's real role; selecting Admin
        // never grants admin rights to a non-admin account.
        if (user.getRole() != request.role()) {
            throw new UnauthorizedAccessException("This account is not registered for the selected role.");
        }
        return authService.issueSession(user);
    }

    private static String normaliseEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
