package Blood.Donation;

import Blood.Donation.repository.FacilityDirectoryRepository;
import Blood.Donation.service.HospitalDirectoryImportService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class HospitalDirectoryImportRollbackTests {

    @Autowired
    private HospitalDirectoryImportService importService;

    @MockitoSpyBean
    private FacilityDirectoryRepository directoryRepository;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        Mockito.reset(directoryRepository);
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "admin@bloodbridge.org", null,
                        List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void transactionRollbackStillWorksWhenLaterSaveFails() throws Exception {
        Path csv = writeCsv();
        String firstSourceId = "ROLLBACK-FIRST";
        String secondSourceId = "ROLLBACK-SECOND";
        RuntimeException injectedFailure = new RuntimeException("force second save failure");

        Mockito.doThrow(injectedFailure).when(directoryRepository).saveAndFlush(
                Mockito.argThat(dir -> dir != null && secondSourceId.equals(dir.getSourceRecordId())));

        RuntimeException thrown = assertThrows(RuntimeException.class, () -> importService.execute(csv));
        assertTrue(thrown == injectedFailure || thrown.getCause() == injectedFailure
                || (thrown.getMessage() != null && thrown.getMessage().contains("force second save failure")));

        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", firstSourceId).isEmpty(),
                "First inserted record must be rolled back after later failure");
        assertTrue(directoryRepository.findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", secondSourceId).isEmpty(),
                "Failed second record must not remain");
    }

    private Path writeCsv() throws Exception {
        String header = "facility_type,name,address,district,state,data_source,source_record_id\n";
        String first = "HOSPITAL,Rollback Hospital One,Address One,Kolkata,West Bengal,HOSPITAL_DIRECTORY_CSV,ROLLBACK-FIRST\n";
        String second = "HOSPITAL,Rollback Hospital Two,Address Two,Howrah,West Bengal,HOSPITAL_DIRECTORY_CSV,ROLLBACK-SECOND\n";
        Path path = tempDir.resolve("rollback.csv");
        Files.writeString(path, header + first + second);
        return path;
    }
}
