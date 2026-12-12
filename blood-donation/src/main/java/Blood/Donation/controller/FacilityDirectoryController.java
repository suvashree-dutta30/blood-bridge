package Blood.Donation.controller;

import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryDto;
import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryCreateRequest;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.service.FacilityDirectoryService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/facilities")
public class FacilityDirectoryController {

    private final FacilityDirectoryService directoryService;

    public FacilityDirectoryController(FacilityDirectoryService directoryService) {
        this.directoryService = directoryService;
    }

    /**
     * Get all APPROVED facility directory records, paginated.
     * Accessible to any authenticated user.
     */
    @GetMapping
    public ResponseEntity<Page<FacilityDirectoryDto>> listApproved(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<FacilityDirectoryDto> page = directoryService.getApproved(pageable);
        return ResponseEntity.ok(page);
    }

    /**
     * Public directory listing: APPROVED and PENDING records (never REJECTED),
     * each labelled with its verification status. Supports district/name/type/status filters.
     */
    @GetMapping("/directory")
    public ResponseEntity<Page<FacilityDirectoryDto>> publicDirectory(
            @RequestParam(required = false) Blood.Donation.entity.FacilityType facilityType,
            @RequestParam(required = false) VerificationStatus status,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String q,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        return ResponseEntity.ok(directoryService.getPublicDirectory(facilityType, status, district, q, pageable));
    }

    /** Public aggregate summary: counts by type/status and district coverage only. */
    @GetMapping("/summary")
    public ResponseEntity<Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectorySummaryDto> summary() {
        return ResponseEntity.ok(directoryService.summary());
    }

    /**
     * Get an APPROVED facility directory record by ID.
     * Accessible to any authenticated user.
     * Returns 404 if the record does not exist or is not APPROVED.
     */
    @GetMapping("/{id}")
    public ResponseEntity<FacilityDirectoryDto> getApproved(@PathVariable Long id) {
        FacilityDirectoryDto dto = directoryService.getApproved(id);
        return ResponseEntity.ok(dto);
    }

    /**
     * Get all directory records including PENDING and REJECTED.
     * Accessible to ADMIN only.
     */
    @GetMapping("/admin/all")
    public ResponseEntity<Page<FacilityDirectoryDto>> listAll(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<FacilityDirectoryDto> page = directoryService.getAll(pageable);
        return ResponseEntity.ok(page);
    }

    /**
     * Get all PENDING directory records.
     * Accessible to ADMIN only.
     */
    @GetMapping("/admin/pending")
    public ResponseEntity<Page<FacilityDirectoryDto>> listPending(
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<FacilityDirectoryDto> page = directoryService.getPending(pageable);
        return ResponseEntity.ok(page);
    }

    /**
     * Create a new directory record (ADMIN only).
     * Performs duplicate detection before inserting.
     * New records are created with verification_status = PENDING.
     */
    @PostMapping
    public ResponseEntity<FacilityDirectoryDto> create(
            @Valid @RequestBody FacilityDirectoryCreateRequest request) {
        FacilityDirectoryDto dto = directoryService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    /**
     * Verify (approve/reject) a directory record (ADMIN only).
     */
    @PatchMapping("/{id}/verification")
    public ResponseEntity<FacilityDirectoryDto> verify(
            @PathVariable Long id,
            @RequestBody VerificationRequest request) {
        FacilityDirectoryDto dto = directoryService.verify(id, request.status());
        return ResponseEntity.ok(dto);
    }

    /**
     * Link a directory record to an existing hospital (ADMIN only).
     */
    @PostMapping("/{id}/link-hospital/{hospitalId}")
    public ResponseEntity<FacilityDirectoryDto> linkToHospital(
            @PathVariable Long id,
            @PathVariable Long hospitalId) {
        FacilityDirectoryDto dto = directoryService.linkToHospital(id, hospitalId);
        return ResponseEntity.ok(dto);
    }

    /**
     * Link a directory record to an existing blood bank (ADMIN only).
     */
    @PostMapping("/{id}/link-blood-bank/{bloodBankId}")
    public ResponseEntity<FacilityDirectoryDto> linkToBloodBank(
            @PathVariable Long id,
            @PathVariable Long bloodBankId) {
        FacilityDirectoryDto dto = directoryService.linkToBloodBank(id, bloodBankId);
        return ResponseEntity.ok(dto);
    }

    public record VerificationRequest(VerificationStatus status) {}
}
