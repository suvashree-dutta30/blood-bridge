package Blood.Donation;

import Blood.Donation.dto.FacilityDirectoryImportDtos.FacilityDirectoryImportConfirmRequest;
import Blood.Donation.dto.FacilityDirectoryImportDtos.FacilityDirectoryImportReport;
import Blood.Donation.entity.FacilityDirectory;
import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.repository.FacilityDirectoryRepository;
import Blood.Donation.security.CurrentUser;
import Blood.Donation.service.DuplicateReviewPolicy;
import Blood.Donation.service.HospitalDirectoryImportService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.lang.reflect.Method;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class HospitalDirectoryImportTests {

    @Autowired
    private HospitalDirectoryImportService importService;

    @Autowired
    private FacilityDirectoryRepository directoryRepository;

    private Path testCsv;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() throws Exception {
        testCsv = new ClassPathResource("hospital-import-test.csv").getFile().toPath();
        asAdmin();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void asAdmin() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin@bloodbridge.org", null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
        );
    }

    // ------------------------------------------------------------------
    // Dry-run tests
    // ------------------------------------------------------------------

    @Test
    void dryRunDoesNotWrite() {
        long before = directoryRepository.count();

        FacilityDirectoryImportReport report = importService.dryRun(testCsv);

        long after = directoryRepository.count();
        assertEquals(before, after, "Dry-run must not write to the database");
        assertEquals(5, report.totalRecords());
        assertEquals(0, report.insertedRecords());
    }

    @Test
    void dryRunClassifiesRecordsCorrectly() {
        FacilityDirectoryImportReport report = importService.dryRun(testCsv);

        assertEquals(5, report.totalRecords());
        // 3 valid hospital records eligible; 2 invalid:
        //   - 1 blood-bank row (wrong facility_type)
        //   - 1 hospital row with missing address
        assertEquals(3, report.newRecordsEligible());
        assertEquals(2, report.invalidRecords());
        assertEquals(0, report.existingSourceIdMatches());
    }

    @Test
    void overlongContactPhoneIsRejectedAsInvalidInsteadOfAbortingTheImport() throws Exception {
        Path csv = tempDir.resolve("long-phone.csv");
        Files.writeString(csv, """
                facility_type,name,address,city,district,state,latitude,longitude,contact_phone,contact_email,data_source,source_record_id,verification_status
                HOSPITAL,"Long Phone Hospital","1 Test Road",,"Kolkata","West Bengal",,,"03312345678, 03312345679, 03312345680, 03312345681",,HOSPITAL_DIRECTORY_CSV,TEST-LONG-1,PENDING
                """);

        FacilityDirectoryImportReport report = importService.dryRun(csv);

        assertEquals(1, report.totalRecords());
        assertEquals(0, report.newRecordsEligible());
        assertEquals(1, report.invalidRecords());
        assertTrue(report.invalidSourceIds().contains("TEST-LONG-1"));
    }

    @Test
    void confirmTokenIsRequiredForImport() {
        assertFalse(new FacilityDirectoryImportConfirmRequest(null).isConfirmed());
        assertFalse(new FacilityDirectoryImportConfirmRequest("WRONG").isConfirmed());
        assertTrue(new FacilityDirectoryImportConfirmRequest(
                FacilityDirectoryImportConfirmRequest.REQUIRED_TOKEN).isConfirmed());
    }

    // ------------------------------------------------------------------
    // Import tests
    // ------------------------------------------------------------------

    @Test
    @Transactional
    void executeInsertsOnlyValidHospitalRecords() {
        FacilityDirectoryImportReport report = importService.execute(testCsv);

        assertEquals(3, report.insertedRecords());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId(
                "HOSPITAL_DIRECTORY_CSV", "TEST-001").isPresent());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId(
                "HOSPITAL_DIRECTORY_CSV", "TEST-002").isPresent());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId(
                "HOSPITAL_DIRECTORY_CSV", "TEST-003").isPresent());
    }

    @Test
    @Transactional
    void importedRecordsHavePendingStatusAndNoInventedFields() {
        importService.execute(testCsv);

        var imported = directoryRepository.findByDataSourceAndSourceRecordId(
                "HOSPITAL_DIRECTORY_CSV", "TEST-001").orElseThrow();
        assertEquals(FacilityType.HOSPITAL, imported.getFacilityType());
        assertEquals(VerificationStatus.PENDING, imported.getVerificationStatus());
        assertNull(imported.getCity(), "city must remain NULL");
        assertNull(imported.getLatitude(), "latitude must remain NULL");
        assertNull(imported.getLongitude(), "longitude must remain NULL");
        assertNull(imported.getContactEmail(), "email must remain NULL");
        assertNull(imported.getLinkedHospital(), "no fake hospital links");
        assertNull(imported.getLinkedBloodBank(), "no fake blood bank links");
        assertEquals("Kolkata", imported.getDistrict());
        assertEquals("West Bengal", imported.getState());
    }

    @Test
    @Transactional
    void nonHospitalRecordIsNeverImported() {
        importService.execute(testCsv);

        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId(
                "BLOOD_BANK_CANDIDATE", "BB-001").isEmpty());
        assertTrue(directoryRepository.findAll().stream()
                .noneMatch(d -> "Should Not Import".equals(d.getName())));
    }

    @Test
    @Transactional
    void repeatImportDoesNotCreateDuplicates() {
        importService.execute(testCsv);
        long afterFirst = directoryRepository.count();

        FacilityDirectoryImportReport second = importService.execute(testCsv);
        long afterSecond = directoryRepository.count();

        assertEquals(afterFirst, afterSecond, "Second import must not add records");
        assertEquals(0, second.insertedRecords());
        assertEquals(3, second.existingSourceIdMatches());
    }

    @Test
    @Transactional
    void invalidRecordIsNotImported() {
        importService.execute(testCsv);

        assertTrue(directoryRepository.findAll().stream()
                .noneMatch(d -> "Invalid Missing Address".equals(d.getName())));
    }

    // ------------------------------------------------------------------
    // Phase 10E.4 reviewed duplicate classifications
    // ------------------------------------------------------------------

    @Test
    void phase10E4ReviewedClassificationsAndExactSourceIdsAreRead() {
        Path reviewCsv = Path.of("../data-import/reports/phase-10e-4-duplicate-candidates.csv");
        DuplicateReviewPolicy policy = DuplicateReviewPolicy.fromCsv(reviewCsv);

        Map<DuplicateReviewPolicy.ReviewClassification, Integer> classifications = policy.classificationCounts();
        assertEquals(1, classifications.get(DuplicateReviewPolicy.ReviewClassification.CONFIRMED_DUPLICATE));
        assertEquals(1, classifications.get(DuplicateReviewPolicy.ReviewClassification.LIKELY_DUPLICATE));
        assertEquals(6, classifications.get(DuplicateReviewPolicy.ReviewClassification.DISTINCT_FACILITIES));
        assertEquals(2, classifications.get(DuplicateReviewPolicy.ReviewClassification.NEEDS_MANUAL_VERIFICATION));
        assertEquals(10, policy.candidates().size());
        assertEquals(10, classifications.values().stream().mapToInt(Integer::intValue).sum());

        Map<String, List<String>> triggerIds = policy.triggerSourceIdsByClassification();
        assertEquals(Set.of("31635"),
                Set.copyOf(triggerIds.get("CONFIRMED_DUPLICATE")));
        assertEquals(Set.of("31624"),
                Set.copyOf(triggerIds.get("LIKELY_DUPLICATE")));
        assertEquals(Set.of("31025", "31602", "31615", "31837", "31896", "31897"),
                Set.copyOf(triggerIds.get("DISTINCT_FACILITIES")));
        assertEquals(Set.of("31021", "31088"),
                Set.copyOf(triggerIds.get("NEEDS_MANUAL_VERIFICATION")));

        assertEquals(Set.of("31025", "31602", "31615", "31837", "31896", "31897"),
                Set.copyOf(policy.approvedSourceIds()));
        assertTrue(policy.classificationSourceIds().get("CONFIRMED_DUPLICATE").contains("31619"));
        assertTrue(policy.classificationSourceIds().get("CONFIRMED_DUPLICATE").contains("31635"));
        assertTrue(policy.classificationSourceIds().get("LIKELY_DUPLICATE").contains("31400"));
        assertTrue(policy.classificationSourceIds().get("LIKELY_DUPLICATE").contains("31624"));
        assertTrue(policy.classificationSourceIds().get("NEEDS_MANUAL_VERIFICATION").contains("31020"));
        assertTrue(policy.classificationSourceIds().get("NEEDS_MANUAL_VERIFICATION").contains("31021"));
        assertTrue(policy.classificationSourceIds().get("NEEDS_MANUAL_VERIFICATION").contains("30986"));
        assertTrue(policy.classificationSourceIds().get("NEEDS_MANUAL_VERIFICATION").contains("31088"));
    }

    @Test
    @Transactional
    void reviewedDistinctFacilityIsNotSilentlySkippedByPossibleDuplicate() throws Exception {
        // Reviewed DISTINCT_FACILITIES candidate 31025; first member 31014
        // creates name+district+state which would otherwise trigger POSSIBLE_DUPLICATE.
        Path csv = writeCsv("distinct.csv",
                hospitalRow("31014", "Dreamland Nursing Home", "Address A", "Bardhaman"),
                hospitalRow("31025", "Dreamland Nursing Home", "Address B", "Bardhaman"));
        long before = directoryRepository.count();

        FacilityDirectoryImportReport report = importService.dryRun(csv);

        assertEquals(before, directoryRepository.count(), "Dry-run must not write");
        assertEquals(2, report.totalRecords());
        assertEquals(2, report.newRecordsEligible());
        assertEquals(0, report.possibleDuplicates());
        assertEquals(0, report.exactDuplicates());
        assertEquals(0, report.existingSourceIdMatches());
        assertEquals(0, report.invalidRecords());
        assertEquals(List.of("31014", "31025"), report.finalProposedImportSet());
        assertTrue(report.approvedReviewSourceIds().contains("31025"));
        assertEquals(6, report.approvedReviewClassifications().get("DISTINCT_FACILITIES"));
        assertTrue(report.details().stream().anyMatch(d -> d.startsWith("REVIEWED_DISTINCT_FACILITY: 31025")));
    }

    @Test
    @Transactional
    void reviewedDistinctFacilityRemainsEligibleForExecuteOnlyWithOtherChecks() throws Exception {
        Path csv = writeCsv("distinct-execute.csv",
                hospitalRow("31014", "Dreamland Nursing Home", "Address A", "Bardhaman"),
                hospitalRow("31025", "Dreamland Nursing Home", "Address B", "Bardhaman"));

        FacilityDirectoryImportReport report = importService.execute(csv);

        assertEquals(2, report.insertedRecords());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", "31025").isPresent());
        var inserted = directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", "31025").orElseThrow();
        assertEquals(FacilityType.HOSPITAL, inserted.getFacilityType());
        assertEquals(VerificationStatus.PENDING, inserted.getVerificationStatus());
        assertNull(inserted.getCity());
        assertNull(inserted.getLatitude());
        assertNull(inserted.getLongitude());
        assertNull(inserted.getContactEmail());
    }

    @Test
    @Transactional
    void reviewedConfirmedDuplicateIsExcluded() throws Exception {
        Path csv = writeCsv("confirmed.csv",
                hospitalRow("31619", "Confirmed Hospital", "Same Address", "Kolkata"),
                hospitalRow("31635", "Confirmed Hospital", "Same Address", "Kolkata"));

        FacilityDirectoryImportReport report = importService.execute(csv);

        assertEquals(1, report.insertedRecords());
        assertEquals(List.of("31619"), report.finalProposedImportSet());
        assertTrue(report.excludedReviewClassifications().get("CONFIRMED_DUPLICATE") == 1);
        assertTrue(report.excludedReviewSourceIds().contains("31635"));
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", "31635").isEmpty());
        assertTrue(report.details().stream().anyMatch(d -> d.startsWith("REVIEW_EXCLUDED_CONFIRMED_DUPLICATE: 31635")));
    }

    @Test
    @Transactional
    void reviewedLikelyDuplicateIsExcludedPendingHumanResolution() throws Exception {
        Path csv = writeCsv("likely.csv",
                hospitalRow("31400", "Likely Hospital", "Address A", "Kolkata"),
                hospitalRow("31624", "Likely Hospital", "Address B", "Kolkata"));

        FacilityDirectoryImportReport report = importService.execute(csv);

        assertEquals(0, report.insertedRecords());
        assertEquals(List.of(), report.finalProposedImportSet());
        assertEquals(1, report.excludedReviewClassifications().get("LIKELY_DUPLICATE"));
        assertTrue(report.excludedReviewSourceIds().contains("31400"));
        assertTrue(report.excludedReviewSourceIds().contains("31624"));
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", "31400").isEmpty());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", "31624").isEmpty());
    }

    @Test
    @Transactional
    void bothReviewedUnresolvedCandidatesAreExcludedPendingVerification() throws Exception {
        Path csv = writeCsv("unresolved.csv",
                hospitalRow("31020", "Katwa Nursing Home", "Address A", "Bardhaman"),
                hospitalRow("31021", "Katwa Nursing Home", "Address B", "Bardhaman"),
                hospitalRow("30986", "Eve Land Nursing Home", "Address C", "Bardhaman"),
                hospitalRow("31088", "Eve Land Nursing Home", "Address D", "Bardhaman"));

        FacilityDirectoryImportReport report = importService.execute(csv);

        assertEquals(0, report.insertedRecords());
        assertEquals(List.of(), report.finalProposedImportSet());
        assertEquals(2, report.excludedReviewClassifications().get("NEEDS_MANUAL_VERIFICATION"));
        for (String sourceId : List.of("31020", "31021", "30986", "31088")) {
            assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", sourceId).isEmpty());
            assertTrue(report.excludedReviewSourceIds().contains(sourceId));
        }
    }

    @Test
    @Transactional
    void reviewedDistinctFacilityCannotOverrideExistingSourceIdMatch() throws Exception {
        FacilityDirectory existing = new FacilityDirectory();
        existing.setFacilityType(FacilityType.HOSPITAL);
        existing.setName("Already Present");
        existing.setAddress("Elsewhere");
        existing.setDistrict("Kolkata");
        existing.setState("West Bengal");
        existing.setDataSource("HOSPITAL_DIRECTORY_CSV");
        existing.setSourceRecordId("31025");
        existing.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.saveAndFlush(existing);

        Path csv = writeCsv("distinct-source-id.csv",
                hospitalRow("31014", "Dreamland Nursing Home", "Address A", "Bardhaman"),
                hospitalRow("31025", "Dreamland Nursing Home", "Address B", "Bardhaman"));

        FacilityDirectoryImportReport report = importService.dryRun(csv);

        assertEquals(1, report.existingSourceIdMatches());
        assertEquals(1, report.existingDatabaseMatches());
        assertEquals(List.of("31025"), report.otherDuplicateMatchSourceIds());
        assertFalse(report.finalProposedImportSet().contains("31025"));
        assertTrue(report.finalProposedImportSet().contains("31014"));
    }

    @Test
    @Transactional
    void reviewedDistinctFacilityCannotOverrideExactDuplicateMatch() throws Exception {
        FacilityDirectory existing = new FacilityDirectory();
        existing.setFacilityType(FacilityType.HOSPITAL);
        existing.setName("Dreamland Nursing Home");
        existing.setAddress("Address B");
        existing.setDistrict("Kolkata"); // does not matter; exact match uses supplied district/state/name/address
        existing.setState("West Bengal");
        existing.setDataSource("HOSPITAL_DIRECTORY_CSV");
        existing.setSourceRecordId("UNRELATED-ID");
        existing.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.saveAndFlush(existing);

        Path csv = writeCsv("distinct-exact.csv",
                hospitalRow("31014", "Dreamland Nursing Home", "Address A", "Bardhaman"),
                hospitalRow("31025", "Dreamland Nursing Home", "Address B", "Bardhaman"));
        // Adjust existing exact key to match reviewed record's Bardhaman row.
        existing.setDistrict("Bardhaman");
        directoryRepository.saveAndFlush(existing);

        FacilityDirectoryImportReport report = importService.dryRun(csv);

        assertEquals(1, report.exactDuplicates());
        assertFalse(report.finalProposedImportSet().contains("31025"));
        assertTrue(report.existingDatabaseMatchSourceIds().contains("31025"));
    }

    @Test
    void actualCleanedSourceDryRunRepresentsPhase10E4ReviewedDecisions() {
        Path actualCleanedCsv = Path.of("../data-import/processed/west-bengal-hospitals-cleaned.csv");
        FacilityDirectoryRepository repository = org.mockito.Mockito.mock(FacilityDirectoryRepository.class);
        CurrentUser currentUser = org.mockito.Mockito.mock(CurrentUser.class);
        HospitalDirectoryImportService service = new HospitalDirectoryImportService(repository, currentUser);
        org.mockito.Mockito.when(repository.findByDataSourceAndSourceRecordId(org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());
        org.mockito.Mockito.when(repository.findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of());
        org.mockito.Mockito.when(repository.findByNameIgnoreCaseAndDistrictIgnoreCaseAndStateIgnoreCase(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of());

        FacilityDirectoryImportReport report = service.dryRun(actualCleanedCsv);

        assertEquals(1158, report.totalRecords());
        // 4 source rows carry contact_phone values longer than the 40-character
        // column; they are rejected explicitly instead of aborting the import.
        assertEquals(4, report.invalidRecords());
        assertEquals(0, report.insertedRecords());
        assertEquals(0, report.existingSourceIdMatches());
        assertEquals(report.newRecordsEligible(), report.finalProposedImportSet().size());
        assertEquals(6, report.approvedReviewClassifications().get("DISTINCT_FACILITIES"));
        assertEquals(1, report.excludedReviewClassifications().get("CONFIRMED_DUPLICATE"));
        assertEquals(1, report.excludedReviewClassifications().get("LIKELY_DUPLICATE"));
        assertEquals(2, report.excludedReviewClassifications().get("NEEDS_MANUAL_VERIFICATION"));
        assertEquals(Set.of("31025", "31602", "31615", "31837", "31896", "31897"),
                Set.copyOf(report.approvedReviewSourceIds()));

        for (String sourceId : List.of("31635", "31624", "31020", "31021", "30986", "31088")) {
            assertFalse(report.finalProposedImportSet().contains(sourceId), sourceId + " must remain excluded");
        }
        for (String sourceId : List.of("31025", "31602", "31615", "31837", "31896", "31897")) {
            assertTrue(report.finalProposedImportSet().contains(sourceId), sourceId + " must remain eligible");
        }
        org.mockito.Mockito.verify(repository, org.mockito.Mockito.never())
                .saveAndFlush(org.mockito.ArgumentMatchers.any());

        System.out.println("PHASE10E4_ACTUAL_DRY_RUN total=" + report.totalRecords()
                + " eligible=" + report.newRecordsEligible()
                + " existingSourceIdMatches=" + report.existingSourceIdMatches()
                + " exactDuplicates=" + report.exactDuplicates()
                + " possibleDuplicates=" + report.possibleDuplicates()
                + " invalid=" + report.invalidRecords()
                + " inserted=" + report.insertedRecords()
                + " existingDatabaseMatches=" + report.existingDatabaseMatches()
                + " otherDuplicateMatches=" + report.otherDuplicateMatches()
                + " approved=" + report.approvedReviewClassifications()
                + " excluded=" + report.excludedReviewClassifications());
    }

    @Test
    void invalidAndUnknownReviewClassificationsFailSafely() throws Exception {
        String header = "candidate_number,candidate_category,primary_source_record_id,duplicate_source_record_id,"
                + "source_record_ids,recommendation,reason\n";
        Path invalidReview = tempDir.resolve("invalid-review.csv");
        Files.writeString(invalidReview, header
                + "1,POSSIBLE,31014,31025,31014;31025,UNKNOWN_CLASSIFICATION,test\n");
        assertThrows(IllegalStateException.class, () -> DuplicateReviewPolicy.fromCsv(invalidReview));

        Path blankReview = tempDir.resolve("blank-review.csv");
        Files.writeString(blankReview, header + "1,POSSIBLE,31014,31025,31014;31025,,test\n");
        assertThrows(IllegalStateException.class, () -> DuplicateReviewPolicy.fromCsv(blankReview));

        Path lowerCaseReview = tempDir.resolve("lowercase-review.csv");
        Files.writeString(lowerCaseReview, header
                + "1,POSSIBLE,31014,31025,31014;31025,distinct_facilities,test\n");
        assertThrows(IllegalStateException.class, () -> DuplicateReviewPolicy.fromCsv(lowerCaseReview));
    }

    @Test
    void transactionalSaveFailurePropagatesForRollback() throws Exception {
        FacilityDirectoryRepository repository = org.mockito.Mockito.mock(FacilityDirectoryRepository.class);
        CurrentUser currentUser = org.mockito.Mockito.mock(CurrentUser.class);
        HospitalDirectoryImportService service = new HospitalDirectoryImportService(repository, currentUser);

        org.mockito.Mockito.when(repository.findByDataSourceAndSourceRecordId(org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());
        org.mockito.Mockito.when(repository.findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of());
        org.mockito.Mockito.when(repository.findByNameIgnoreCaseAndDistrictIgnoreCaseAndStateIgnoreCase(
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
                .thenReturn(List.of());

        RuntimeException saveFailure = new RuntimeException("force transactional rollback test");
        org.mockito.Mockito.when(repository.saveAndFlush(org.mockito.ArgumentMatchers.any()))
                .thenReturn(new FacilityDirectory())
                .thenThrow(saveFailure);

        Path csv = writeCsv("rollback.csv",
                hospitalRow("ROLLBACK-1", "Rollback Hospital One", "Address A", "Kolkata"),
                hospitalRow("ROLLBACK-2", "Rollback Hospital Two", "Address B", "Howrah"));

        RuntimeException thrown = assertThrows(RuntimeException.class, () -> service.execute(csv));
        assertSame(saveFailure, thrown);
        org.mockito.Mockito.verify(repository, org.mockito.Mockito.times(2))
                .saveAndFlush(org.mockito.ArgumentMatchers.any());

        Method execute = HospitalDirectoryImportService.class.getMethod("execute", Path.class);
        assertNotNull(execute.getAnnotation(Transactional.class),
                "execute must remain transactional so Spring rolls back earlier saves");
    }

    private Path writeCsv(String filename, String... dataRows) throws Exception {
        String header = "facility_type,name,address,district,state,data_source,source_record_id\n";
        Path path = tempDir.resolve(filename);
        Files.writeString(path, header + String.join("\n", dataRows) + "\n");
        return path;
    }

    private String hospitalRow(String sourceRecordId, String name, String address, String district) {
        return String.join(",",
                "HOSPITAL", name, address, district, "West Bengal", "HOSPITAL_DIRECTORY_CSV", sourceRecordId);
    }
}
