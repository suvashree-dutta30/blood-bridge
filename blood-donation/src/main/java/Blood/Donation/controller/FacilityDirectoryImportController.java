package Blood.Donation.controller;

import Blood.Donation.dto.FacilityDirectoryImportDtos.FacilityDirectoryImportConfirmRequest;
import Blood.Donation.dto.FacilityDirectoryImportDtos.FacilityDirectoryImportReport;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.service.HospitalDirectoryImportService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * ADMIN-only import endpoints for the hospital facility directory.
 *
 * - GET  /api/facilities/import/dry-run  -> analysis only, NO writes
 * - POST /api/facilities/import/execute  -> writes, requires explicit confirmation token
 */
@RestController
@RequestMapping("/api/facilities/import")
public class FacilityDirectoryImportController {

    private final HospitalDirectoryImportService importService;

    public FacilityDirectoryImportController(HospitalDirectoryImportService importService) {
        this.importService = importService;
    }

    /**
     * Dry-run: reports what an import would do. Performs NO writes.
     * ADMIN only (enforced in service via CurrentUser.requireAdmin()).
     */
    @GetMapping("/dry-run")
    public ResponseEntity<FacilityDirectoryImportReport> dryRun() {
        return ResponseEntity.ok(importService.dryRunConfigured());
    }

    /**
     * Actual import: performs writes transactionally.
     * Requires a separate explicit confirmation token. ADMIN only.
     */
    @PostMapping("/execute")
    public ResponseEntity<FacilityDirectoryImportReport> execute(
            @Valid @RequestBody FacilityDirectoryImportConfirmRequest request) {
        if (request == null || !request.isConfirmed()) {
            throw new InvalidRequestException(
                    "Import requires explicit confirmation token '" 
                            + FacilityDirectoryImportConfirmRequest.REQUIRED_TOKEN + "'.");
        }
        return ResponseEntity.ok(importService.executeConfigured());
    }
}
