package Blood.Donation.service;

import Blood.Donation.dto.AuthDtos.ChangePasswordRequest;
import Blood.Donation.dto.AuthDtos.LoginRequest;
import Blood.Donation.dto.AuthDtos.LoginResponse;
import Blood.Donation.dto.AuthDtos.RegisterRequest;
import Blood.Donation.dto.AuthDtos.UserDto;
import Blood.Donation.entity.AccountStatus;
import Blood.Donation.entity.AuthToken;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.Patient;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.DuplicateResourceException;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.UnauthorizedAccessException;
import Blood.Donation.repository.AuthTokenRepository;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.repository.PatientRepository;
import Blood.Donation.repository.UserRepository;
import Blood.Donation.security.CurrentUser;
import Blood.Donation.security.TokenHasher;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodBankRepository bloodBankRepository;
    private final AuthTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final CurrentUser currentUser;
    private final NotificationService notificationService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.auth.token-ttl-hours}")
    private long tokenTtlHours;

    public AuthService(UserRepository userRepository, PatientRepository patientRepository,
                       HospitalRepository hospitalRepository, BloodBankRepository bloodBankRepository,
                       AuthTokenRepository tokenRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, CurrentUser currentUser,
                       NotificationService notificationService) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodBankRepository = bloodBankRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.currentUser = currentUser;
        this.notificationService = notificationService;
    }

    /** Registration is public for the four domain roles, never for ADMIN. */
    @Transactional
    public UserDto register(RegisterRequest request) {
        if (request.role() == Role.ADMIN) {
            throw new ForbiddenAccessException("Administrator accounts are created by the system only.");
        }
        String email = normaliseEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with that email already exists.");
        }
        validateRoleFields(request);

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password())); // BCrypt, never plain text
        user.setFullName(requireText(request.fullName(), "Full name"));
        user.setPhone(request.phone() == null ? null : request.phone().trim());
        user.setRole(request.role());
        user.setAccountStatus(request.role() == Role.PATIENT
                ? AccountStatus.ACTIVE : AccountStatus.PENDING_APPROVAL);
        user = userRepository.save(user);

        switch (request.role()) {
            case PATIENT -> {
                Patient patient = new Patient();
                patient.setUser(user);
                patient.setFullName(user.getFullName());
                patient.setAge(request.age());
                patient.setBloodGroup(request.bloodGroup());
                patient.setPhone(request.phone());
                patient.setEmail(email);
                patient.setLocation(request.location());
                patient.setLatitude(request.latitude());
                patient.setLongitude(request.longitude());
                patientRepository.save(patient);
                user.setLinkedEntityId(patient.getId());
            }
            case HOSPITAL -> {
                Hospital hospital = new Hospital();
                hospital.setUser(user);
                hospital.setName(requireText(request.institutionName(), "Institution name"));
                hospital.setRegistrationNumber(requireText(request.registrationNumber(), "Hospital registration number"));
                hospital.setAddress(requireText(request.address(), "Address"));
                hospital.setCity(requireText(request.city(), "City"));
                hospital.setDistrict(requireText(request.district(), "District"));
                hospital.setState(requireText(request.state(), "State"));
                hospital.setLatitude(request.latitude());
                hospital.setLongitude(request.longitude());
                hospital.setContactPhone(trimToNull(request.contactPhone() != null ? request.contactPhone() : request.phone()));
                hospital.setContactEmail(trimToNull(request.contactEmail() != null ? request.contactEmail() : email));
                hospital.setBeds(request.beds());
                hospital.setVerificationStatus(VerificationStatus.PENDING);
                hospitalRepository.save(hospital);
                user.setLinkedEntityId(hospital.getId());
                notifyInstitutionRegistration(request.role(), hospital.getName());
            }
            case GOVERNMENT_BLOOD_BANK, PRIVATE_BLOOD_BANK -> {
                OwnershipType ownership = request.ownershipType() != null
                        ? request.ownershipType()
                        : (request.role() == Role.GOVERNMENT_BLOOD_BANK
                            ? OwnershipType.GOVERNMENT : OwnershipType.PRIVATE);
                if (ownership != expectedOwnership(request.role())) {
                    throw new InvalidRequestException("Ownership type does not match the chosen role.");
                }
                BloodBank bank = new BloodBank();
                bank.setUser(user);
                bank.setName(requireText(request.institutionName(), "Institution name"));
                bank.setOwnershipType(ownership);
                bank.setAddress(requireText(request.address(), "Address"));
                bank.setCity(requireText(request.city(), "City"));
                bank.setDistrict(requireText(request.district(), "District"));
                bank.setState(requireText(request.state(), "State"));
                bank.setLatitude(request.latitude());
                bank.setLongitude(request.longitude());
                bank.setContactPhone(trimToNull(request.contactPhone() != null ? request.contactPhone() : request.phone()));
                bank.setContactEmail(trimToNull(request.contactEmail() != null ? request.contactEmail() : email));
                bank.setVerificationStatus(VerificationStatus.PENDING);
                bank.setCode("BB-" + user.getId());
                bloodBankRepository.save(bank);
                user.setLinkedEntityId(bank.getId());
                notifyInstitutionRegistration(request.role(), bank.getName());
            }
            default -> throw new InvalidRequestException("Unsupported role.");
        }
        return toDto(userRepository.save(user));
    }

    /** Returns an opaque token. Only its SHA-256 hash is stored. */
    @Transactional
    public LoginResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(
                    normaliseEmail(request.email()), request.password()));
        } catch (AuthenticationException ex) {
            throw new UnauthorizedAccessException("Incorrect email or password.");
        }
        User user = userRepository.findByEmailIgnoreCase(request.email())
                .orElseThrow(() -> new UnauthorizedAccessException("Incorrect email or password."));
        return issueSession(user);
    }

    /**
     * Creates a bearer session for an already identified user, enforcing the
     * same account-status and institutional approval rules as password login.
     * Used by passwordless email verification after the code is validated.
     */
    @Transactional
    public LoginResponse issueSession(User user) {
        if (!user.canLogin()) {
            throw new UnauthorizedAccessException("This account is not active yet. Wait for administrator approval.");
        }
        // Institutional accounts may log in only after the institution itself is APPROVED.
        if (user.getRole() == Role.HOSPITAL && hospitalRepository.findByUserId(user.getId())
                .map(h -> h.getVerificationStatus() != VerificationStatus.APPROVED).orElse(true)) {
            throw new UnauthorizedAccessException("This hospital account is not approved yet.");
        }
        if (user.getRole().isBloodBank() && bloodBankRepository.findByUserId(user.getId())
                .map(b -> b.getVerificationStatus() != VerificationStatus.APPROVED).orElse(true)) {
            throw new UnauthorizedAccessException("This blood-bank account is not approved yet.");
        }

        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        AuthToken token = new AuthToken();
        token.setTokenHash(TokenHasher.sha256(rawToken));
        token.setUser(user);
        token.setExpiresAt(LocalDateTime.now().plusHours(tokenTtlHours));
        tokenRepository.save(token);

        return new LoginResponse(rawToken, "Bearer", tokenTtlHours * 3600L, toDto(user));
    }

    @Transactional
    public void logout() {
        User user = currentUser.require();
        List<AuthToken> tokens = tokenRepository.findByUserId(user.getId());
        tokens.forEach(token -> token.setRevoked(true));
        tokenRepository.saveAll(tokens);
    }

    @Transactional(readOnly = true)
    public UserDto me() {
        return toDto(currentUser.require());
    }

    @Transactional
    public UserDto changePassword(ChangePasswordRequest request) {
        User user = currentUser.require();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new UnauthorizedAccessException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        return toDto(userRepository.save(user));
    }

    public static UserDto toDto(User user) {
        return new UserDto(user.getId(), user.getEmail(), user.getFullName(), user.getPhone(),
                user.getRole(), user.getAccountStatus(), user.getLinkedEntityId(), user.getCreatedAt());
    }

    private void validateRoleFields(RegisterRequest request) {
        requireText(request.fullName(), "Full name");
        if (request.phone() == null || request.phone().isBlank()) {
            throw new InvalidRequestException("Contact number is required.");
        }
        if (request.password() == null || request.password().isEmpty()) {
            throw new InvalidRequestException("Password is required.");
        }

        if (request.role() != Role.PATIENT) {
            if (request.confirmPassword() == null || !request.password().equals(request.confirmPassword())) {
                throw new InvalidRequestException("Password and password confirmation do not match.");
            }
            requireText(request.institutionName(), "Institution name");
            requireText(request.address(), "Address");
            requireText(request.city(), "City");
            requireText(request.district(), "District");
            requireText(request.state(), "State");
            String contactPhone = request.contactPhone() != null ? request.contactPhone() : request.phone();
            requireText(contactPhone, "Contact number");
            String contactEmail = request.contactEmail() != null ? request.contactEmail() : request.email();
            requireText(contactEmail, "Official institutional email");
        }

        if (request.role() == Role.HOSPITAL) {
            requireText(request.registrationNumber(), "Hospital registration number");
            if (hospitalRepository.findByRegistrationNumber(request.registrationNumber().trim()).isPresent()) {
                throw new DuplicateResourceException("That hospital registration number is already in use.");
            }
        }
    }

    private static String requireText(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new InvalidRequestException(fieldName + " is required.");
        }
        return value.trim();
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private OwnershipType expectedOwnership(Role role) {
        return role == Role.GOVERNMENT_BLOOD_BANK ? OwnershipType.GOVERNMENT : OwnershipType.PRIVATE;
    }

    private void notifyInstitutionRegistration(Role role, String institutionName) {
        String institutionType = role == Role.HOSPITAL ? "Hospital" : "Blood Bank";
        String message = "New institutional registration submitted: " + institutionName
                + ". Type: " + institutionType
                + ". Registration date: " + LocalDateTime.now()
                + ". Application status: PENDING.";
        notificationService.notifyAdminsOnce(NotificationType.INSTITUTION_REGISTRATION, message, null);
    }

    private String normaliseEmail(String email) {
        if (email == null) {
            throw new InvalidRequestException("Email is required.");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
