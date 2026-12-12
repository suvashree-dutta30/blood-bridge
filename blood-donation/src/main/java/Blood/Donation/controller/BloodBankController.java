package Blood.Donation.controller;

import Blood.Donation.dto.BloodBankDtos.BloodBankDto;
import Blood.Donation.dto.BloodBankDtos.BloodBankUpdateRequest;
import Blood.Donation.dto.BloodBankDtos.VerificationRequest;
import Blood.Donation.dto.RequestDtos.AssignBankRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.service.BloodBankService;
import Blood.Donation.service.BloodRequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/blood-banks")
public class BloodBankController {

    private final BloodBankService bankService;
    private final BloodRequestService requestService;

    public BloodBankController(BloodBankService bankService, BloodRequestService requestService) {
        this.bankService = bankService;
        this.requestService = requestService;
    }

    @GetMapping("/me")
    public BloodBankDto myProfile() {
        return bankService.myProfile();
    }

    @PatchMapping("/me")
    public BloodBankDto updateMyProfile(@Valid @RequestBody BloodBankUpdateRequest request) {
        return bankService.updateMyProfile(request);
    }

    @GetMapping("/me/requests")
    public Page<BloodRequestDto> myRequests(
            @PageableDefault(size = 20, sort = "requestDate", direction = Sort.Direction.DESC) Pageable pageable) {
        return bankService.myIncomingRequests(pageable);
    }

    @GetMapping("/me/requests/available")
    public Page<BloodRequestDto> availableRequests(@PageableDefault(size = 20) Pageable pageable) {
        return bankService.availableRequests(pageable);
    }

    @GetMapping("/me/requests/fulfilled")
    public Page<BloodRequestDto> fulfilledRequests(@PageableDefault(size = 20) Pageable pageable) {
        return bankService.fulfilledRequests(pageable);
    }

    /** Bank staff accepting a request = assign it to themselves and put it under review. */
    @PostMapping("/me/requests/{id}/accept")
    public BloodRequestDto accept(@PathVariable Long id) {
        Long myBankId = bankService.myProfile().id();
        return requestService.assign(id, new AssignBankRequest(myBankId));
    }

    @GetMapping
    public Page<BloodBankDto> list(@RequestParam(required = false) OwnershipType ownershipType,
                                   @RequestParam(required = false) String city,
                                   @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return bankService.list(pageable, ownershipType, city);
    }

    @GetMapping("/{id}")
    public BloodBankDto get(@PathVariable Long id) {
        return bankService.get(id);
    }

    @PatchMapping("/{id}/verification")
    public BloodBankDto verify(@PathVariable Long id, @Valid @RequestBody VerificationRequest request) {
        return bankService.verify(id, request);
    }
}
