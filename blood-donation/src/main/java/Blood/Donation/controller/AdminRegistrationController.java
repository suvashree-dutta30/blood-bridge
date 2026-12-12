package Blood.Donation.controller;

import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.security.CurrentUser;
import Blood.Donation.service.BloodBankService;
import Blood.Donation.service.HospitalService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Administrator-only institutional registration queue. Never returns credentials. */
@RestController
@RequestMapping("/api/admin/registrations")
public class AdminRegistrationController {

    private final HospitalRepository hospitalRepository;
    private final BloodBankRepository bloodBankRepository;
    private final HospitalService hospitalService;
    private final BloodBankService bloodBankService;
    private final CurrentUser currentUser;

    public AdminRegistrationController(HospitalRepository hospitalRepository,
                                       BloodBankRepository bloodBankRepository,
                                       HospitalService hospitalService,
                                       BloodBankService bloodBankService,
                                       CurrentUser currentUser) {
        this.hospitalRepository = hospitalRepository;
        this.bloodBankRepository = bloodBankRepository;
        this.hospitalService = hospitalService;
        this.bloodBankService = bloodBankService;
        this.currentUser = currentUser;
    }

    public record RegistrationApplicationDto(
            Long id,
            String institutionName,
            String institutionType,
            LocalDateTime registrationDate,
            VerificationStatus status,
            String contactPerson,
            String contactEmail,
            String contactPhone,
            String address,
            String city,
            String district,
            String state,
            String registrationNumber) {}

    public record ReviewRequest(@NotNull VerificationStatus status, String note) {}

    @GetMapping("/pending")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<RegistrationApplicationDto> pending() {
        currentUser.requireAdmin();
        List<RegistrationApplicationDto> applications = new ArrayList<>();

        for (Hospital hospital : hospitalRepository.findByVerificationStatus(VerificationStatus.PENDING)) {
            applications.add(new RegistrationApplicationDto(
                    hospital.getId(), hospital.getName(), "HOSPITAL", hospital.getCreatedAt(),
                    hospital.getVerificationStatus(), safeUserFullName(hospital.getUser()), hospital.getContactEmail(),
                    hospital.getContactPhone(), hospital.getAddress(), hospital.getCity(), hospital.getDistrict(),
                    hospital.getState(), hospital.getRegistrationNumber()));
        }
        for (BloodBank bank : bloodBankRepository.findByVerificationStatus(VerificationStatus.PENDING)) {
            applications.add(new RegistrationApplicationDto(
                    bank.getId(), bank.getName(), "BLOOD_BANK", bank.getCreatedAt(), bank.getVerificationStatus(),
                    safeUserFullName(bank.getUser()), bank.getContactEmail(), bank.getContactPhone(), bank.getAddress(),
                    bank.getCity(), bank.getDistrict(), bank.getState(), null));
        }
        applications.sort(Comparator.comparing(RegistrationApplicationDto::registrationDate,
                Comparator.nullsLast(Comparator.reverseOrder())));
        return applications;
    }

    @PatchMapping("/hospitals/{id}")
    public Blood.Donation.dto.HospitalDtos.HospitalDto reviewHospital(@PathVariable Long id,
                                                                            @Valid @RequestBody ReviewRequest request) {
        currentUser.requireAdmin();
        Blood.Donation.dto.HospitalDtos.VerificationRequest verification =
                new Blood.Donation.dto.HospitalDtos.VerificationRequest(request.status(), request.note());
        return hospitalService.verify(id, verification);
    }

    @PatchMapping("/blood-banks/{id}")
    public Blood.Donation.dto.BloodBankDtos.BloodBankDto reviewBloodBank(@PathVariable Long id,
                                                                          @Valid @RequestBody ReviewRequest request) {
        currentUser.requireAdmin();
        Blood.Donation.dto.BloodBankDtos.VerificationRequest verification =
                new Blood.Donation.dto.BloodBankDtos.VerificationRequest(request.status(), request.note());
        return bloodBankService.verify(id, verification);
    }

    private static String safeUserFullName(Blood.Donation.entity.User user) {
        return user == null ? null : user.getFullName();
    }
}
