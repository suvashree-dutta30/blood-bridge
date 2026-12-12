package Blood.Donation.service;

import Blood.Donation.dto.PatientDtos.PatientDto;
import Blood.Donation.dto.PatientDtos.PatientUpdateRequest;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.Patient;
import Blood.Donation.entity.Role;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.PatientRepository;
import Blood.Donation.repository.UserRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Objects;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final UserRepository userRepository;
    private final CurrentUser currentUser;

    public PatientService(PatientRepository patientRepository, UserRepository userRepository,
                          CurrentUser currentUser) {
        this.patientRepository = patientRepository;
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PatientDto myProfile() {
        return toDto(currentUser.requireOwnedPatient());
    }

    @Transactional
    public PatientDto updateMyProfile(PatientUpdateRequest request) {
        Patient patient = currentUser.requireOwnedPatient();
        if (request.fullName() != null) patient.setFullName(request.fullName());
        if (request.age() != null) patient.setAge(request.age());
        if (request.bloodGroup() != null) patient.setBloodGroup(request.bloodGroup());
        if (request.phone() != null) patient.setPhone(request.phone());
        if (request.email() != null) patient.setEmail(request.email());
        if (request.location() != null) patient.setLocation(request.location());
        if (request.latitude() != null) patient.setLatitude(request.latitude());
        if (request.longitude() != null) patient.setLongitude(request.longitude());
        if (request.preferredHospital() != null) patient.setPreferredHospital(request.preferredHospital());
        if (request.active() != null) patient.setActive(request.active());
        return toDto(patientRepository.save(patient));
    }

    @Transactional(readOnly = true)
    public PatientDto get(Long id) {
        var caller = currentUser.require();
        Patient patient = find(id);
        if (caller.getRole() != Role.ADMIN
                && !Objects.equals(patient.getUser().getId(), caller.getId())) {
            // Hospital staff see the patient name on the request; the full
            // profile stays private to the patient and administrators.
            throw new ForbiddenAccessException("You can only view your own patient profile.");
        }
        return toDto(patient);
    }

    @Transactional(readOnly = true)
    public Page<PatientDto> list(Pageable pageable) {
        currentUser.requireAdmin();
        return patientRepository.findAll(pageable).map(this::toDto);
    }

    /** Blood group reference data for the frontend. */
    public List<String> bloodGroups() {
        return Arrays.stream(BloodGroup.values()).map(BloodGroup::getLabel).toList();
    }

    private Patient find(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient profile not found."));
    }

    private PatientDto toDto(Patient p) {
        return new PatientDto(p.getId(), p.getUser().getId(), p.getFullName(), p.getAge(), p.getBloodGroup(),
                p.getPhone(), p.getEmail(), p.getLocation(), p.getLatitude(), p.getLongitude(),
                p.getPreferredHospital(), p.isActive(), p.getCreatedAt());
    }
}
