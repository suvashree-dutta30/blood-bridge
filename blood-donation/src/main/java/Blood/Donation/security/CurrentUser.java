package Blood.Donation.security;

import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.Patient;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.exception.UnauthorizedAccessException;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.repository.PatientRepository;
import Blood.Donation.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Central place for "who is calling?" and ownership checks.
 * Services call these helpers so one user cannot read or edit another user's
 * records, and only the owning bank can touch its stock.
 */
@Component
public class CurrentUser {

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodBankRepository bloodBankRepository;

    public CurrentUser(UserRepository userRepository, PatientRepository patientRepository,
                       HospitalRepository hospitalRepository, BloodBankRepository bloodBankRepository) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodBankRepository = bloodBankRepository;
    }

    public User require() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()
                || "anonymousUser".equals(auth.getPrincipal())) {
            throw new UnauthorizedAccessException("Please log in first.");
        }
        return userRepository.findByEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new UnauthorizedAccessException("Account no longer exists."));
    }

    public boolean isAdmin() {
        return require().getRole() == Role.ADMIN;
    }

    public void requireAdmin() {
        User user = require();
        if (user.getRole() != Role.ADMIN || !user.canLogin()) {
            throw new ForbiddenAccessException("This action is limited to network administrators.");
        }
    }

    public void requireSelfOrAdmin(Long userId) {
        User user = require();
        if (user.getRole() != Role.ADMIN && !Objects.equals(user.getId(), userId)) {
            throw new ForbiddenAccessException("You can only access your own account.");
        }
    }

    public Patient requireOwnedPatient() {
        User user = require();
        if (user.getRole() != Role.PATIENT || !user.canLogin()) {
            throw new ForbiddenAccessException("An active patient account is required.");
        }
        return patientRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found."));
    }

    public Hospital requireOwnedHospital() {
        User user = require();
        if (user.getRole() != Role.HOSPITAL || !user.canLogin()) {
            throw new ForbiddenAccessException("An active hospital account is required.");
        }
        Hospital hospital = hospitalRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Hospital profile not found."));
        if (hospital.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ForbiddenAccessException("Hospital approval is required.");
        }
        return hospital;
    }

    /** Only a blood-bank ACCOUNT may modify stock - including administrators. */
    public BloodBank requireOwnedBloodBank() {
        User user = require();
        if (!user.getRole().isBloodBank() || !user.canLogin()) {
            throw new ForbiddenAccessException("Only an active blood bank account may manage inventory.");
        }
        BloodBank bloodBank = bloodBankRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank profile not found."));
        if (bloodBank.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ForbiddenAccessException("Blood-bank approval is required.");
        }
        return bloodBank;
    }
}
