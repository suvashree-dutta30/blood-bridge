package Blood.Donation.controller;

import Blood.Donation.dto.InventoryDtos.DonationDto;
import Blood.Donation.dto.InventoryDtos.DonationRequest;
import Blood.Donation.dto.InventoryDtos.InventoryAdjustRequest;
import Blood.Donation.dto.InventoryDtos.InventoryCreateRequest;
import Blood.Donation.dto.InventoryDtos.InventoryDto;
import Blood.Donation.dto.InventoryDtos.InventoryTransactionDto;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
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
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @PostMapping
    public ResponseEntity<InventoryDto> addStock(@Valid @RequestBody InventoryCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.addStock(request));
    }

    @PatchMapping("/{id}/adjust")
    public InventoryDto adjust(@PathVariable Long id, @Valid @RequestBody InventoryAdjustRequest request) {
        return inventoryService.adjust(id, request);
    }

    @PatchMapping("/{id}/expire")
    public InventoryDto expire(@PathVariable Long id, @RequestParam(required = false) String reason) {
        return inventoryService.markExpired(id, reason);
    }

    @GetMapping("/me")
    public Page<InventoryDto> myStock(@PageableDefault(size = 20, sort = "lastUpdated",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return inventoryService.myStock(pageable);
    }

    /**
     * Public aggregate availability: total available units and per-blood-group
     * totals only. No facility, patient, batch or transaction data.
     */
    @GetMapping("/public-availability")
    public Blood.Donation.dto.InventoryDtos.PublicAvailabilityDto publicAvailability() {
        return inventoryService.publicAvailability();
    }

    /** Shared report: never includes the private clinical release note. */
    @GetMapping("/shared")
    public Page<InventoryDto> sharedStock(@RequestParam(required = false) BloodGroup bloodGroup,
                                          @RequestParam(required = false) BloodComponent component,
                                          @RequestParam(required = false) Integer minUnits,
                                          @PageableDefault(size = 20) Pageable pageable) {
        return inventoryService.sharedStock(pageable, bloodGroup, component, minUnits);
    }

    @GetMapping("/bank/{bankId}")
    public Page<InventoryDto> bankStock(@PathVariable Long bankId, @PageableDefault(size = 20) Pageable pageable) {
        return inventoryService.bankStock(bankId, pageable);
    }

    @PostMapping("/donations")
    public ResponseEntity<DonationDto> recordDonation(@Valid @RequestBody DonationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inventoryService.recordDonation(request));
    }

    @GetMapping("/donations")
    public Page<DonationDto> donations(@PageableDefault(size = 20, sort = "createdAt",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return inventoryService.donations(pageable);
    }

    @GetMapping("/transactions")
    public Page<InventoryTransactionDto> transactions(@PageableDefault(size = 20, sort = "createdAt",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return inventoryService.transactions(pageable);
    }
}
