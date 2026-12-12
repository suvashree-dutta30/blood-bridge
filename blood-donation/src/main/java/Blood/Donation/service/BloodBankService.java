package Blood.Donation.service;

import Blood.Donation.dto.BloodBankDtos.BloodBankDto;
import Blood.Donation.dto.BloodBankDtos.BloodBankUpdateRequest;
import Blood.Donation.dto.BloodBankDtos.VerificationRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.entity.AccountStatus;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.BloodRequestRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BloodBankService {

    private final BloodBankRepository bloodBankRepository;
    private final BloodRequestRepository bloodRequestRepository;
    private final CurrentUser currentUser;
    private final NotificationService notificationService;

    public BloodBankService(BloodBankRepository bloodBankRepository,
                            BloodRequestRepository bloodRequestRepository, CurrentUser currentUser,
                            NotificationService notificationService) {
        this.bloodBankRepository = bloodBankRepository;
        this.bloodRequestRepository = bloodRequestRepository;
        this.currentUser = currentUser;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public BloodBankDto myProfile() {
        return toDto(currentUser.requireOwnedBloodBank());
    }

    @Transactional
    public BloodBankDto updateMyProfile(BloodBankUpdateRequest request) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        if (request.name() != null) bank.setName(request.name());
        if (request.address() != null) bank.setAddress(request.address());
        if (request.city() != null) bank.setCity(request.city());
        if (request.district() != null) bank.setDistrict(request.district());
        if (request.state() != null) bank.setState(request.state());
        if (request.latitude() != null) bank.setLatitude(request.latitude());
        if (request.longitude() != null) bank.setLongitude(request.longitude());
        if (request.contactPhone() != null) bank.setContactPhone(request.contactPhone());
        if (request.contactEmail() != null) bank.setContactEmail(request.contactEmail());
        return toDto(bloodBankRepository.save(bank));
    }

    @Transactional(readOnly = true)
    public BloodBankDto get(Long id) {
        BloodBank bank = find(id);
        if (bank.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ResourceNotFoundException("Blood bank not found.");
        }
        return toDto(bank);
    }

    @Transactional(readOnly = true)
    public Page<BloodBankDto> list(Pageable pageable, OwnershipType ownershipType, String city) {
        return bloodBankRepository.findApprovedByFilters(ownershipType, city, pageable).map(BloodBankService::toDto);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> myIncomingRequests(Pageable pageable) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        return bloodRequestRepository.findByAssignedBloodBankId(bank.getId(), pageable)
                .map(BloodRequestService::toDto);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> availableRequests(Pageable pageable) {
        return bloodRequestRepository
                .findByStatusAndAssignedBloodBankIsNull(Blood.Donation.entity.RequestStatus.PENDING, pageable)
                .map(BloodRequestService::toDto);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> fulfilledRequests(Pageable pageable) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        return bloodRequestRepository.findByAssignedBloodBankIdAndStatus(
                        bank.getId(), Blood.Donation.entity.RequestStatus.FULFILLED, pageable)
                .map(BloodRequestService::toDto);
    }

    @Transactional
    public BloodBankDto verify(Long id, VerificationRequest request) {
        currentUser.requireAdmin();
        if (request.status() != VerificationStatus.APPROVED && request.status() != VerificationStatus.REJECTED) {
            throw new Blood.Donation.exception.InvalidRequestException(
                    "Institutional review status must be APPROVED or REJECTED.");
        }
        BloodBank bank = find(id);
        bank.setVerificationStatus(request.status());
        bank.getUser().setAccountStatus(request.status() == VerificationStatus.APPROVED
                ? AccountStatus.ACTIVE : AccountStatus.SUSPENDED);
        BloodBank saved = bloodBankRepository.save(bank);
        notificationService.notify(saved.getUser(), NotificationType.INSTITUTION_REVIEW,
                "Blood bank application " + saved.getName() + " reviewed. Type: Blood Bank. Registration date: "
                        + saved.getCreatedAt() + ". Application status: " + saved.getVerificationStatus() + "."
                        + (request.note() == null || request.note().isBlank() ? "" : " Note: " + request.note().trim()),
                null);
        return toDto(saved);
    }

    private BloodBank find(Long id) {
        return bloodBankRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found."));
    }

    public static BloodBankDto toDto(BloodBank b) {
        return new BloodBankDto(b.getId(), b.getUser().getId(), b.getName(), b.getCode(),
                b.getOwnershipType(), b.getAddress(), b.getCity(), b.getDistrict(), b.getState(), b.getLatitude(),
                b.getLongitude(), b.getContactPhone(), b.getContactEmail(), b.getVerificationStatus(),
                b.getCreatedAt());
    }
}
