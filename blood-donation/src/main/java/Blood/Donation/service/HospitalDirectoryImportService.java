package Blood.Donation.service;

import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryCreateRequest;
import Blood.Donation.dto.FacilityDirectoryImportDtos.FacilityDirectoryImportReport;
import Blood.Donation.entity.FacilityDirectory;
import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.repository.FacilityDirectoryRepository;
import Blood.Donation.security.CurrentUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Controlled, repeatable import for the cleaned West Bengal hospital directory CSV.
 *
 * Safety rules:
 * - Reads only the configured hospital CSV (not blood bank candidates).
 * - Dry-run is the default and performs no writes.
 * - Actual import requires an explicit confirmation token and is fully transactional.
 * - Missing coordinates/contact fields remain NULL. No geocoding or invented data.
 * - Every imported record is PENDING.
 */
@Service
public class HospitalDirectoryImportService {

    private static final Logger log = LoggerFactory.getLogger(HospitalDirectoryImportService.class);
    private static final String HOSPITAL_DIRECTORY_CSV = "HOSPITAL_DIRECTORY_CSV";
    private static final String FACILITY_TYPE_HOSPITAL = "HOSPITAL";

    private final FacilityDirectoryRepository directoryRepository;
    private final CurrentUser currentUser;

    @Value("${app.import.hospital-csv-path:../data-import/processed/west-bengal-hospitals-cleaned.csv}")
    private String configuredCsvPath;

    /**
     * Explicit per-record duplicate-review decisions (Phase 10E.4).
     * Only DISTINCT_FACILITIES records may bypass generic POSSIBLE_DUPLICATE;
     * every other check remains unchanged.
     */
    @Value("${app.import.duplicate-review-csv-path:../data-import/reports/phase-10e-4-duplicate-candidates.csv}")
    private String configuredReviewCsvPath = "../data-import/reports/phase-10e-4-duplicate-candidates.csv";

    public HospitalDirectoryImportService(FacilityDirectoryRepository directoryRepository,
                                          CurrentUser currentUser) {
        this.directoryRepository = directoryRepository;
        this.currentUser = currentUser;
    }

    // ------------------------------------------------------------------
    // Dry run — NO WRITES
    // ------------------------------------------------------------------

    /**
     * Analyse the CSV and report what would happen. Never writes to the database.
     */
    @Transactional(readOnly = true)
    public FacilityDirectoryImportReport dryRun(Path csvPath) {
        currentUser.requireAdmin();
        return analyse(csvPath, false);
    }

    /**
     * Dry-run using the configured CSV path.
     */
    @Transactional(readOnly = true)
    public FacilityDirectoryImportReport dryRunConfigured() {
        return dryRun(Path.of(configuredCsvPath));
    }

    // ------------------------------------------------------------------
    // Actual import — WRITES, fully transactional
    // ------------------------------------------------------------------

    /**
     * Execute the import. Fully transactional: any failure rolls back all inserts.
     */
    @Transactional
    public FacilityDirectoryImportReport execute(Path csvPath) {
        currentUser.requireAdmin();
        return analyse(csvPath, true);
    }

    /**
     * Import using the configured CSV path.
     */
    @Transactional
    public FacilityDirectoryImportReport executeConfigured() {
        return execute(Path.of(configuredCsvPath));
    }

    // ------------------------------------------------------------------
    // Core analysis / import logic
    // ------------------------------------------------------------------

    private FacilityDirectoryImportReport analyse(Path csvPath, boolean write) {
        List<ImportRow> rows;
        try {
            rows = readCsv(csvPath);
        } catch (IOException e) {
            throw new IllegalStateException("Unable to read hospital CSV: " + csvPath, e);
        }

        // Review data is explicit, auditable, and fail-closed. Unknown review
        // classifications or a missing review CSV prevent any writes.
        DuplicateReviewPolicy reviewPolicy = DuplicateReviewPolicy.fromCsv(Path.of(configuredReviewCsvPath));

        int total = rows.size();
        int eligible = 0;
        int existingSourceId = 0;
        int exactDuplicates = 0;
        int possibleDuplicates = 0;
        int invalid = 0;
        int inserted = 0;
        List<String> details = new ArrayList<>();
        List<String> invalidSourceIds = new ArrayList<>();
        List<String> existingDatabaseMatchSourceIds = new ArrayList<>();
        List<String> otherDuplicateMatchSourceIds = new ArrayList<>();
        List<String> finalProposedImportSet = new ArrayList<>();

        Set<String> batchSourceIds = new HashSet<>();
        Set<String> batchNameAddressState = new HashSet<>();
        Set<String> batchNameDistrictState = new HashSet<>();

        for (ImportRow row : rows) {
            if (!row.valid()) {
                invalid++;
                String invalidSourceId = safeId(row);
                invalidSourceIds.add(invalidSourceId);
                details.add("INVALID (sourceRecordId=" + invalidSourceId + "): " + row.reason());
                continue;
            }

            String sourceRecordId = row.sourceRecordId();
            String sourceReviewClassification = reviewPolicy.classificationForAnySourceId(sourceRecordId)
                    .map(Enum::name)
                    .orElse("UNREVIEWED");

            // Explicitly reviewed exclusions. No automatic merge, retention,
            // reclassification, or choice between conflicting records.
            if (reviewPolicy.isBlockedSourceId(sourceRecordId)) {
                details.add("REVIEW_EXCLUDED_" + sourceReviewClassification + ": "
                        + sourceRecordId + " - " + row.name());
                continue;
            }

            // Check 1: existing source record ID (primary idempotency key)
            boolean databaseSourceIdMatch = directoryRepository.findByDataSourceAndSourceRecordId(
                    HOSPITAL_DIRECTORY_CSV, sourceRecordId).isPresent();
            if (databaseSourceIdMatch) {
                existingDatabaseMatchSourceIds.add(sourceRecordId);
            }
            if (databaseSourceIdMatch || batchSourceIds.contains(sourceRecordId)) {
                existingSourceId++;
                otherDuplicateMatchSourceIds.add(sourceRecordId);
                details.add("EXISTING_SOURCE_ID: " + sourceRecordId + " - " + row.name());
                continue;
            }

            // Check 2: exact duplicate by name + address + state
            String nasKey = normalise(row.name() + "|" + row.address() + "|" + row.state());
            boolean databaseNameAddressStateMatch = !directoryRepository
                    .findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                            row.name(), row.address(), row.state()).isEmpty();
            if (databaseNameAddressStateMatch) {
                existingDatabaseMatchSourceIds.add(sourceRecordId);
            }
            if (databaseNameAddressStateMatch || batchNameAddressState.contains(nasKey)) {
                exactDuplicates++;
                otherDuplicateMatchSourceIds.add(sourceRecordId);
                details.add("EXACT_DUPLICATE: " + row.name() + " - " + row.address());
                continue;
            }

            // Check 3: possible duplicate by name + district + state.
            // Only an explicitly reviewed DISTINCT_FACILITIES record may bypass
            // this check. Source-ID, EXACT, invalid, reviewed-exclusion, DB,
            // transactional, PENDING, NULL-field, and source checks are NOT bypassed.
            String ndsKey = normalise(row.name() + "|" + row.district() + "|" + row.state());
            boolean databaseNameDistrictStateMatch = !directoryRepository
                    .findByNameIgnoreCaseAndDistrictIgnoreCaseAndStateIgnoreCase(
                            row.name(), row.district(), row.state()).isEmpty();
            if (databaseNameDistrictStateMatch) {
                existingDatabaseMatchSourceIds.add(sourceRecordId);
            }
            boolean possibleDuplicate = databaseNameDistrictStateMatch || batchNameDistrictState.contains(ndsKey);
            boolean reviewedDistinctFacility = reviewPolicy.isReviewedDistinctFacility(sourceRecordId);
            if (possibleDuplicate && !reviewedDistinctFacility) {
                possibleDuplicates++;
                otherDuplicateMatchSourceIds.add(sourceRecordId);
                details.add("POSSIBLE_DUPLICATE (review): " + row.name() + " - " + row.district());
                continue;
            }

            // Eligible for import
            eligible++;
            finalProposedImportSet.add(sourceRecordId);
            batchSourceIds.add(sourceRecordId);
            batchNameAddressState.add(nasKey);
            batchNameDistrictState.add(ndsKey);

            if (possibleDuplicate && reviewedDistinctFacility) {
                details.add("REVIEWED_DISTINCT_FACILITY: " + sourceRecordId + " - " + row.name());
            }

            if (write) {
                // Final guard: explicitly reviewed exclusions can never reach save.
                if (reviewPolicy.isBlockedSourceId(sourceRecordId)) {
                    throw new IllegalStateException("Reviewed source record is not eligible: " + sourceRecordId);
                }

                FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                        FacilityType.HOSPITAL,
                        row.name(),
                        row.address(),
                        null,               // city: NULL — not fabricated
                        row.district(),
                        row.state(),
                        null,               // latitude: NULL — no geocoding
                        null,               // longitude: NULL
                        row.contactPhone(),
                        null,               // email: NULL — not available
                        HOSPITAL_DIRECTORY_CSV,
                        sourceRecordId
                );

                FacilityDirectory dir = new FacilityDirectory();
                dir.setFacilityType(request.facilityType());
                dir.setName(request.name());
                dir.setAddress(request.address());
                dir.setCity(request.city());
                dir.setDistrict(request.district());
                dir.setState(request.state());
                dir.setLatitude(request.latitude());
                dir.setLongitude(request.longitude());
                dir.setContactPhone(request.contactPhone());
                dir.setContactEmail(request.contactEmail());
                dir.setDataSource(request.dataSource());
                dir.setSourceRecordId(request.sourceRecordId());
                dir.setVerificationStatus(VerificationStatus.PENDING);
                // linkedHospital / linkedBloodBank remain NULL — no fake accounts

                directoryRepository.saveAndFlush(dir);
                inserted++;
            } else {
                details.add("ELIGIBLE: " + sourceRecordId + " - " + row.name());
            }
        }

        FacilityDirectoryImportReport report = new FacilityDirectoryImportReport(
                csvPath.toString(), total, eligible, existingSourceId, exactDuplicates,
                possibleDuplicates, invalid, inserted, details,
                reviewPolicy.approvedClassificationCounts(),
                reviewPolicy.approvedSourceIds(),
                reviewPolicy.excludedClassificationCounts(),
                reviewPolicy.excludedSourceIds(),
                reviewPolicy.classificationSourceIds(),
                existingDatabaseMatchSourceIds.size(),
                existingDatabaseMatchSourceIds,
                otherDuplicateMatchSourceIds.size(),
                otherDuplicateMatchSourceIds,
                invalidSourceIds,
                finalProposedImportSet);

        log.info("Hospital directory import {}: total={}, eligible={}, inserted={}, "
                        + "existingSourceId={}, exactDuplicates={}, possibleDuplicates={}, invalid={}, "
                        + "approvedReview={}, excludedReview={}",
                write ? "EXECUTED" : "DRY_RUN", total, eligible, inserted, existingSourceId,
                exactDuplicates, possibleDuplicates, invalid,
                reviewPolicy.approvedClassificationCounts(), reviewPolicy.excludedClassificationCounts());

        return report;
    }

    // ------------------------------------------------------------------
    // CSV parsing helpers
    // ------------------------------------------------------------------

    private List<ImportRow> readCsv(Path csvPath) throws IOException {
        List<ImportRow> rows = new ArrayList<>();
        List<String> lines = Files.readAllLines(csvPath, StandardCharsets.UTF_8);
        if (lines.isEmpty()) {
            return rows;
        }

        // Remove UTF-8 BOM from the first line if present
        String headerLine = lines.get(0);
        if (!headerLine.isEmpty() && headerLine.charAt(0) == '\uFEFF') {
            headerLine = headerLine.substring(1);
        }
        List<String> headers = parseCsvLine(headerLine);
        java.util.Map<String, Integer> index = new java.util.HashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            index.put(headers.get(i).trim(), i);
        }

        for (int i = 1; i < lines.size(); i++) {
            String line = lines.get(i);
            if (line.isBlank()) {
                continue;
            }
            List<String> fields = parseCsvLine(line);
            rows.add(toImportRow(fields, index, i + 1));
        }
        return rows;
    }

    private ImportRow toImportRow(List<String> fields, java.util.Map<String, Integer> index, int lineNo) {
        String facilityType = get(fields, index, "facility_type");
        String dataSource = get(fields, index, "data_source");
        String name = trimToNull(get(fields, index, "name"));
        String address = trimToNull(get(fields, index, "address"));
        String district = trimToNull(get(fields, index, "district"));
        String state = trimToNull(get(fields, index, "state"));
        String sourceRecordId = trimToNull(get(fields, index, "source_record_id"));
        String contactPhone = trimToNull(get(fields, index, "contact_phone"));

        // Only hospital directory records from the configured source are allowed.
        if (!FACILITY_TYPE_HOSPITAL.equalsIgnoreCase(facilityType == null ? "" : facilityType.trim())) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": facility_type is not HOSPITAL");
        }
        if (!HOSPITAL_DIRECTORY_CSV.equalsIgnoreCase(dataSource == null ? "" : dataSource.trim())) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": data_source is not HOSPITAL_DIRECTORY_CSV");
        }
        if (name == null) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": missing name");
        }
        if (address == null) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": missing address");
        }
        if (district == null) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": missing district");
        }
        if (state == null) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": missing state");
        }
        if (sourceRecordId == null) {
            return ImportRow.invalid(null, "line " + lineNo + ": missing source_record_id");
        }
        // Column-length guards: an over-long value would abort the whole
        // transaction with a database error, so reject the row explicitly.
        if (name.length() > 200) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": name exceeds 200 characters");
        }
        if (address.length() > 300) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": address exceeds 300 characters");
        }
        if (district.length() > 100) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": district exceeds 100 characters");
        }
        if (state.length() > 100) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": state exceeds 100 characters");
        }
        if (contactPhone != null && contactPhone.length() > 40) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": contact_phone exceeds 40 characters");
        }
        if (sourceRecordId.length() > 100) {
            return ImportRow.invalid(sourceRecordId, "line " + lineNo + ": source_record_id exceeds 100 characters");
        }

        return ImportRow.valid(name, address, district, state, contactPhone, sourceRecordId);
    }

    private static String get(List<String> fields, java.util.Map<String, Integer> index, String column) {
        Integer i = index.get(column);
        if (i == null || i >= fields.size()) {
            return null;
        }
        return fields.get(i);
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() || "0".equals(trimmed) ? null : trimmed;
    }

    private static String normalise(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private static String safeId(ImportRow row) {
        return row.sourceRecordId() == null ? "?" : row.sourceRecordId();
    }

    /**
     * Minimal RFC4180-style CSV line parser handling quoted fields with commas and doubled quotes.
     */
    private static List<String> parseCsvLine(String line) {
        List<String> result = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    sb.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                result.add(sb.toString());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        result.add(sb.toString());
        return result;
    }

    private record ImportRow(String name, String address, String district, String state,
                             String contactPhone, String sourceRecordId, boolean valid, String reason) {

        static ImportRow valid(String name, String address, String district, String state,
                               String contactPhone, String sourceRecordId) {
            return new ImportRow(name, address, district, state, contactPhone, sourceRecordId, true, null);
        }

        static ImportRow invalid(String sourceRecordId, String reason) {
            return new ImportRow(null, null, null, null, null, sourceRecordId, false, reason);
        }

        static ImportRow invalid(String reason) {
            return invalid(null, reason);
        }
    }
}
