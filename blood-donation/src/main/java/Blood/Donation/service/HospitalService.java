package Blood.Donation.service;

import Blood.Donation.dto.HospitalDtos.HospitalDto;
import Blood.Donation.dto.HospitalDtos.HospitalUpdateRequest;
import Blood.Donation.dto.HospitalDtos.VerificationRequest;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.DuplicateResourceException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class HospitalService {

    private final HospitalRepository hospitalRepository;
    private final CurrentUser currentUser;
    private final NotificationService notificationService;

    public HospitalService(HospitalRepository hospitalRepository, CurrentUser currentUser,
                           NotificationService notificationService) {
        this.hospitalRepository = hospitalRepository;
        this.currentUser = currentUser;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public HospitalDto myProfile() {
        return toDto(currentUser.requireOwnedHospital());
    }

    @Transactional
    public HospitalDto updateMyProfile(HospitalUpdateRequest request) {
        Hospital hospital = currentUser.requireOwnedHospital();
        if (request.name() != null) hospital.setName(request.name());
        if (request.registrationNumber() != null) {
            hospitalRepository.findByRegistrationNumber(request.registrationNumber())
                    .filter(other -> !other.getId().equals(hospital.getId()))
                    .ifPresent(other -> {
                        throw new DuplicateResourceException("That registration number is already in use.");
                    });
            hospital.setRegistrationNumber(request.registrationNumber());
        }
        if (request.address() != null) hospital.setAddress(request.address());
        if (request.city() != null) hospital.setCity(request.city());
        if (request.district() != null) hospital.setDistrict(request.district());
        if (request.state() != null) hospital.setState(request.state());
        if (request.latitude() != null) hospital.setLatitude(request.latitude());
        if (request.longitude() != null) hospital.setLongitude(request.longitude());
        if (request.contactPhone() != null) hospital.setContactPhone(request.contactPhone());
        if (request.contactEmail() != null) hospital.setContactEmail(request.contactEmail());
        if (request.beds() != null) hospital.setBeds(request.beds());
        return toDto(hospitalRepository.save(hospital));
    }

    @Transactional(readOnly = true)
    public HospitalDto get(Long id) {
        Hospital hospital = find(id);
        if (hospital.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ResourceNotFoundException("Hospital not found.");
        }
        return toDto(hospital);
    }

    @Transactional(readOnly = true)
    public Page<HospitalDto> list(Pageable pageable) {
        return hospitalRepository.findByVerificationStatus(VerificationStatus.APPROVED, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public Page<HospitalDto> byCity(String city, Pageable pageable) {
        return hospitalRepository.findByCityContainingIgnoreCaseAndVerificationStatus(
                city, VerificationStatus.APPROVED, pageable).map(this::toDto);
    }

    /** Governance approval/rejection by an administrator; sync linked account. */
    @Transactional
    public HospitalDto verify(Long id, VerificationRequest request) {
        currentUser.requireAdmin();
        if (request.status() != VerificationStatus.APPROVED && request.status() != VerificationStatus.REJECTED) {
            throw new Blood.Donation.exception.InvalidRequestException(
                    "Institutional review status must be APPROVED or REJECTED.");
        }
        Hospital hospital = find(id);
        hospital.setVerificationStatus(request.status());
        hospital.getUser().setAccountStatus(request.status() == VerificationStatus.APPROVED
                ? Blood.Donation.entity.AccountStatus.ACTIVE
                : Blood.Donation.entity.AccountStatus.SUSPENDED);
        Hospital saved = hospitalRepository.save(hospital);
        notificationService.notify(saved.getUser(), NotificationType.INSTITUTION_REVIEW,
                "Hospital application " + saved.getName() + " reviewed. Type: Hospital. Registration date: "
                        + saved.getCreatedAt() + ". Application status: " + saved.getVerificationStatus() + "."
                        + (request.note() == null || request.note().isBlank() ? "" : " Note: " + request.note().trim()),
                null);
        return toDto(saved);
    }

    private Hospital find(Long id) {
        return hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found."));
    }

    private HospitalDto toDto(Hospital h) {
        return new HospitalDto(h.getId(), h.getUser().getId(), h.getName(), h.getRegistrationNumber(),
                h.getAddress(), h.getCity(), h.getDistrict(), h.getState(), h.getLatitude(), h.getLongitude(),
                h.getContactPhone(), h.getContactEmail(), h.getBeds(), h.getVerificationStatus(),
                h.getCreatedAt());
    }
}
