package Blood.Donation;

import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryDto;
import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryCreateRequest;
import Blood.Donation.entity.FacilityDirectory;
import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.FacilityDirectoryRepository;
import Blood.Donation.service.FacilityDirectoryService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class FacilityDirectoryTests {

    @Autowired
    private FacilityDirectoryRepository directoryRepository;

    @Autowired
    private FacilityDirectoryService directoryService;

    // ---------- Repository-level tests ----------

    @Test
    @Transactional
    void saveAndRetrieveApprovedRecord() {
        FacilityDirectory dir = new FacilityDirectory();
        dir.setFacilityType(FacilityType.HOSPITAL);
        dir.setName("Test Hospital");
        dir.setAddress("123 Test Street");
        dir.setCity("Kolkata");
        dir.setDistrict("Kolkata");
        dir.setState("West Bengal");
        dir.setLatitude(22.5726);
        dir.setLongitude(88.3639);
        dir.setContactPhone("+91 33 0000 0000");
        dir.setContactEmail("test@hospital.org");
        dir.setDataSource("TEST_SOURCE");
        dir.setSourceRecordId("TEST-001");
        dir.setVerificationStatus(VerificationStatus.APPROVED);

        FacilityDirectory saved = directoryRepository.save(dir);

        assertNotNull(saved.getId());
        assertEquals(FacilityType.HOSPITAL, saved.getFacilityType());
        assertEquals(VerificationStatus.APPROVED, saved.getVerificationStatus());
        assertNotNull(dir.getImportedAt());
    }

    @Test
    @Transactional
    void findByDataSourceAndSourceRecordIdDetectsDuplicate() {
        FacilityDirectory dir = new FacilityDirectory();
        dir.setFacilityType(FacilityType.BLOOD_BANK);
        dir.setName("Test Blood Bank");
        dir.setCity("Kolkata");
        dir.setState("West Bengal");
        dir.setDataSource("CSV_SOURCE");
        dir.setSourceRecordId("SR-100");
        dir.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.save(dir);

        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("CSV_SOURCE", "SR-100").isPresent());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("CSV_SOURCE", "SR-999").isEmpty());
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("OTHER_SOURCE", "SR-100").isEmpty());
    }

    @Test
    @Transactional
    void findByNameAddressStateDetectsDuplicate() {
        FacilityDirectory dir = new FacilityDirectory();
        dir.setFacilityType(FacilityType.HOSPITAL);
        dir.setName("City General Hospital");
        dir.setAddress("123 Main Street");
        dir.setCity("Kolkata");
        dir.setState("West Bengal");
        dir.setDataSource("CSV_SOURCE");
        dir.setSourceRecordId("SR-200");
        dir.setVerificationStatus(VerificationStatus.APPROVED);
        directoryRepository.save(dir);

        assertEquals(1, directoryRepository.findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                "city general hospital", "123 main street", "west bengal").size());

        assertTrue(directoryRepository.findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                "city general hospital", "different street", "west bengal").isEmpty());
    }

    @Test
    @Transactional
    void findByNameCityStateDetectsDuplicate() {
        FacilityDirectory dir = new FacilityDirectory();
        dir.setFacilityType(FacilityType.BLOOD_BANK);
        dir.setName("Regional Blood Bank");
        dir.setCity("Howrah");
        dir.setState("West Bengal");
        dir.setDataSource("CSV_SOURCE");
        dir.setSourceRecordId("SR-300");
        dir.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.save(dir);

        assertEquals(1, directoryRepository.findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(
                "regional blood bank", "howrah", "west bengal").size());

        assertTrue(directoryRepository.findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(
                "regional blood bank", "kolkata", "west bengal").isEmpty());
    }

    @Test
    @Transactional
    void findByVerificationStatusFiltersCorrectly() {
        FacilityDirectory approved = new FacilityDirectory();
        approved.setFacilityType(FacilityType.HOSPITAL);
        approved.setName("Approved Test Hospital");
        approved.setCity("Kolkata");
        approved.setState("West Bengal");
        approved.setDataSource("TEST");
        approved.setVerificationStatus(VerificationStatus.APPROVED);
        directoryRepository.save(approved);

        FacilityDirectory pending = new FacilityDirectory();
        pending.setFacilityType(FacilityType.HOSPITAL);
        pending.setName("Pending Test Hospital");
        pending.setCity("Kolkata");
        pending.setState("West Bengal");
        pending.setDataSource("TEST");
        pending.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.save(pending);

        List<FacilityDirectory> approvedList = directoryRepository.findByVerificationStatus(VerificationStatus.APPROVED);
        assertEquals(1, approvedList.size());
        assertEquals("Approved Test Hospital", approvedList.get(0).getName());

        List<FacilityDirectory> pendingList = directoryRepository.findByVerificationStatus(VerificationStatus.PENDING);
        assertEquals(1, pendingList.size());
        assertEquals("Pending Test Hospital", pendingList.get(0).getName());
    }

    @Test
    @Transactional
    void serviceGetApprovedReturnsOnlyApproved() {
        FacilityDirectory approved = new FacilityDirectory();
        approved.setFacilityType(FacilityType.HOSPITAL);
        approved.setName("Svc Approved Hospital");
        approved.setCity("Kolkata");
        approved.setState("West Bengal");
        approved.setDataSource("TEST");
        approved.setVerificationStatus(VerificationStatus.APPROVED);
        directoryRepository.save(approved);

        FacilityDirectory pending = new FacilityDirectory();
        pending.setFacilityType(FacilityType.HOSPITAL);
        pending.setName("Svc Pending Hospital");
        pending.setCity("Kolkata");
        pending.setState("West Bengal");
        pending.setDataSource("TEST");
        pending.setVerificationStatus(VerificationStatus.PENDING);
        directoryRepository.save(pending);

        Page<FacilityDirectoryDto> page = directoryService.getApproved(PageRequest.of(0, 20));
        assertEquals(1, page.getTotalElements());
        assertEquals("Svc Approved Hospital", page.getContent().get(0).name());
    }

    @Test
    @Transactional
    void serviceCreateSetsPendingStatus() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.BLOOD_BANK,
                "New Test Blood Bank",
                "123 Test Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                22.5726,
                88.3639,
                "+91 33 0000 0000",
                "test@bank.org",
                "TEST_SOURCE",
                "SR-CREATE-001"
        );

        FacilityDirectoryDto dto = directoryService.create(request);

        assertNotNull(dto.id());
        assertEquals("New Test Blood Bank", dto.name());
        assertEquals(VerificationStatus.PENDING, dto.verificationStatus());
        assertEquals(FacilityType.BLOOD_BANK, dto.facilityType());
    }

    @Test
    @Transactional
    void serviceCreateDetectsDuplicateBySourceAndRecordId() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "Dup Hospital",
                "1 Dup Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "TEST_SOURCE", "SR-DUP-001"
        );

        directoryService.create(request);

        assertThrows(Exception.class, () -> directoryService.create(request));
    }

    @Test
    @Transactional
    void serviceCreateDetectsDuplicateByNameAddressState() {
        asAdmin();
        FacilityDirectoryCreateRequest request1 = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "Unique Hospital",
                "456 Unique Ave",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "SOURCE_A", "SR-A-001"
        );
        directoryService.create(request1);

        FacilityDirectoryCreateRequest request2 = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "unique hospital",
                "456 unique ave",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "SOURCE_B", "SR-B-002"
        );

        assertThrows(Exception.class, () -> directoryService.create(request2));
    }

    @Test
    @Transactional
    void serviceCreateDetectsDuplicateByNameCityState() {
        asAdmin();
        FacilityDirectoryCreateRequest request1 = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "City Clinic",
                null,
                "Howrah",
                null,
                "West Bengal",
                null, null, null, null,
                "SOURCE_A", "SR-C-001"
        );
        directoryService.create(request1);

        FacilityDirectoryCreateRequest request2 = new FacilityDirectoryCreateRequest(
                FacilityType.BLOOD_BANK,
                "CITY CLINIC",
                null,
                "Howrah",
                null,
                "West Bengal",
                null, null, null, null,
                "SOURCE_B", "SR-C-002"
        );

        assertThrows(Exception.class, () -> directoryService.create(request2));
    }

    @Test
    @Transactional
    void serviceCanLinkToBloodBank() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.BLOOD_BANK,
                "Link Test Blood Bank",
                "123 Test Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "TEST_SOURCE", "SR-LINK-BANK-001"
        );

        FacilityDirectoryDto dto = directoryService.create(request);
        Long dirId = dto.id();

        // Link to an existing blood bank (id=2 is the seeded Red Cross Blood Bank)
        FacilityDirectoryDto linked = directoryService.linkToBloodBank(dirId, 2L);
        assertNotNull(linked.linkedBloodBankId());
        assertEquals(2L, linked.linkedBloodBankId());
        assertNull(linked.linkedHospitalId());

        // Verify linking to a hospital after blood bank link fails
        assertThrows(Exception.class, () -> directoryService.linkToHospital(dirId, 1L));
    }

    @Test
    @Transactional
    void serviceLinkToNonexistentHospitalFails() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "Link Test Hospital 2",
                "456 Test Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "TEST_SOURCE", "SR-LINK-HOSP-001"
        );

        FacilityDirectoryDto dto = directoryService.create(request);
        Long dirId = dto.id();

        // Try to link to nonexistent hospital
        assertThrows(ResourceNotFoundException.class,
                () -> directoryService.linkToHospital(dirId, 99999L));
    }

    @Test
    @Transactional
    void serviceLinkToNonexistentBloodBankFails() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.BLOOD_BANK,
                "Link Test Blood Bank 2",
                "789 Test Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "TEST_SOURCE", "SR-LINK-BANK-002"
        );

        FacilityDirectoryDto dto = directoryService.create(request);
        Long dirId = dto.id();

        // Try to link to nonexistent blood bank
        assertThrows(ResourceNotFoundException.class,
                () -> directoryService.linkToBloodBank(dirId, 99999L));
    }

    @Test
    @Transactional
    void serviceCannotLinkBothHospitalAndBloodBank() {
        asAdmin();
        FacilityDirectoryCreateRequest request = new FacilityDirectoryCreateRequest(
                FacilityType.HOSPITAL,
                "Dual Link Test",
                "321 Test Street",
                "Kolkata",
                "Kolkata",
                "West Bengal",
                null, null, null, null,
                "TEST_SOURCE", "SR-DUAL-001"
        );

        FacilityDirectoryDto dto = directoryService.create(request);
        Long dirId = dto.id();

        // Link to hospital first
        directoryService.linkToHospital(dirId, 1L);

        // Then try to link to blood bank - should fail
        assertThrows(InvalidRequestException.class,
                () -> directoryService.linkToBloodBank(dirId, 2L));

        // Verify hospital link is still intact
        FacilityDirectory verify = directoryRepository.findById(dirId).orElseThrow();
        assertNotNull(verify.getLinkedHospital());
        assertEquals(1L, verify.getLinkedHospital().getId());
        assertNull(verify.getLinkedBloodBank());
        assertEquals(VerificationStatus.PENDING, verify.getVerificationStatus());
    }

    private void asAdmin() {
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(
                "admin@bloodbridge.org", null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
        );
    }
}
