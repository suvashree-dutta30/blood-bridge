package Blood.Donation.controller;

import Blood.Donation.dto.HospitalDtos.HospitalDto;
import Blood.Donation.dto.HospitalDtos.HospitalUpdateRequest;
import Blood.Donation.dto.HospitalDtos.VerificationRequest;
import Blood.Donation.dto.InventoryDtos.InventoryDto;
import Blood.Donation.dto.RequestDtos.BloodRequestCreateRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.service.BloodRequestService;
import Blood.Donation.service.HospitalService;
import Blood.Donation.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/hospitals")
public class HospitalController {

    private final HospitalService hospitalService;
    private final BloodRequestService requestService;
    private final InventoryService inventoryService;

    public HospitalController(HospitalService hospitalService, BloodRequestService requestService,
                              InventoryService inventoryService) {
        this.hospitalService = hospitalService;
        this.requestService = requestService;
        this.inventoryService = inventoryService;
    }

    @GetMapping("/me")
    public HospitalDto myProfile() {
        return hospitalService.myProfile();
    }

    @PatchMapping("/me")
    public HospitalDto updateMyProfile(@Valid @RequestBody HospitalUpdateRequest request) {
        return hospitalService.updateMyProfile(request);
    }

    @GetMapping("/me/requests")
    public Page<BloodRequestDto> myRequests(
            @PageableDefault(size = 20, sort = "requestDate", direction = Sort.Direction.DESC) Pageable pageable) {
        return requestService.myRequests(pageable);
    }

    @PostMapping("/requests")
    public ResponseEntity<BloodRequestDto> createRequest(@Valid @RequestBody BloodRequestCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(requestService.create(request));
    }

    /** Shared, read-only view of reported stock. */
    @GetMapping("/me/available-inventory")
    public Page<InventoryDto> availableInventory(
            @RequestParam(required = false) BloodGroup bloodGroup,
            @RequestParam(required = false) BloodComponent component,
            @RequestParam(required = false) Integer minUnits,
            @PageableDefault(size = 20, sort = "lastUpdated", direction = Sort.Direction.DESC) Pageable pageable) {
        return inventoryService.sharedStock(pageable, bloodGroup, component, minUnits);
    }

    @GetMapping
    public Page<HospitalDto> list(@PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return hospitalService.list(pageable);
    }

    @GetMapping("/{id}")
    public HospitalDto get(@PathVariable Long id) {
        return hospitalService.get(id);
    }

    @PatchMapping("/{id}/verification")
    public HospitalDto verify(@PathVariable Long id, @Valid @RequestBody VerificationRequest request) {
        return hospitalService.verify(id, request);
    }
}
