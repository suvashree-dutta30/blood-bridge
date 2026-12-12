package Blood.Donation.config;

import Blood.Donation.entity.AccountStatus;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.BloodRequest;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.InventoryItem;
import Blood.Donation.entity.InventoryStatus;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.Patient;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.BloodRequestRepository;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.repository.InventoryRepository;
import Blood.Donation.repository.PatientRepository;
import Blood.Donation.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Local-development seed data. Every password is BCrypt-hashed before it is
 * saved. Disable with APP_SEED_ENABLED=false in real environments.
 */
@Component
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PatientRepository patientRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodBankRepository bankRepository;
    private final InventoryRepository inventoryRepository;
    private final BloodRequestRepository requestRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.demo-password}")
    private String demoPassword;

    @Value("${app.seed.reset-demo-passwords:false}")
    private boolean resetDemoPasswords;

    public DataInitializer(UserRepository userRepository, PatientRepository patientRepository,
                           HospitalRepository hospitalRepository, BloodBankRepository bankRepository,
                           InventoryRepository inventoryRepository, BloodRequestRepository requestRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.patientRepository = patientRepository;
        this.hospitalRepository = hospitalRepository;
        this.bankRepository = bankRepository;
        this.inventoryRepository = inventoryRepository;
        this.requestRepository = requestRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (resetDemoPasswords) {
            log.warn("DEV ONLY: reset-demo-passwords is enabled. Resetting passwords for predefined demo accounts only. "
                    + "Set APP_SEED_RESET_DEMO_PASSWORDS=false after use.");
        }
        User admin = account("admin@bloodbridge.org", Role.ADMIN, "Central Network Admin");
        User patientUser = account("patient@bloodbridge.org", Role.PATIENT, "Aarav Sharma");
        User hospitalUser = account("hospital@bloodbridge.org", Role.HOSPITAL, "Central Medical Grid, Mumbai");
        User govUser = account("govbank@bloodbridge.org", Role.GOVERNMENT_BLOOD_BANK,
                "National Blood Bank - Mumbai Region");
        User privateUser = account("privatebank@bloodbridge.org", Role.PRIVATE_BLOOD_BANK,
                "Red Cross Blood Bank - Western Region");

        Patient patient = patientUser.getLinkedEntityId() != null
                ? patientRepository.findById(patientUser.getLinkedEntityId()).orElse(null)
                : patientRepository.findByUserId(patientUser.getId()).orElse(null);
        if (patient == null) {
            patient = new Patient();
            patient.setUser(patientUser);
            patient.setFullName(patientUser.getFullName());
            patient.setAge(34);
            patient.setBloodGroup(BloodGroup.O_POSITIVE);
            patient.setPhone("+91 98200 33445");
            patient.setEmail(patientUser.getEmail());
            patient.setLocation("Mumbai");
            patient.setLatitude(19.076);
            patient.setLongitude(72.8777);
            patient = patientRepository.save(patient);
            patientUser.setLinkedEntityId(patient.getId());
        }

        var existingHospital = hospitalRepository.findByUserId(hospitalUser.getId());
        if (existingHospital.isEmpty()) {
            Hospital hospital = new Hospital();
            hospital.setUser(hospitalUser);
            hospital.setName(hospitalUser.getFullName());
            hospital.setRegistrationNumber("MH-HOSP-1001");
            hospital.setCity("Mumbai");
            hospital.setState("Maharashtra");
            hospital.setLatitude(19.076);
            hospital.setLongitude(72.8777);
            hospital.setContactPhone("+91 22 4000 1000");
            hospital.setContactEmail("blood@cmg-hospital.org");
            hospital.setBeds(1200);
            hospital.setVerificationStatus(VerificationStatus.APPROVED);
            hospitalRepository.save(hospital);
            hospitalUser.setLinkedEntityId(hospital.getId());
        } else if (resetDemoPasswords) {
            Hospital hospital = existingHospital.get();
            hospital.setVerificationStatus(VerificationStatus.APPROVED);
            hospitalRepository.save(hospital);
        }

        var existingGovBank = bankRepository.findByUserId(govUser.getId());
        BloodBank govBank;
        if (existingGovBank.isEmpty()) {
            BloodBank bank = new BloodBank();
            bank.setUser(govUser);
            bank.setName(govUser.getFullName());
            bank.setCode("NBB");
            bank.setOwnershipType(OwnershipType.GOVERNMENT);
            bank.setCity("Mumbai");
            bank.setState("Maharashtra");
            bank.setLatitude(19.076);
            bank.setLongitude(72.8777);
            bank.setContactPhone("+91 22 4000 1800");
            bank.setContactEmail("ops@nationalbloodbank.org");
            bank.setVerificationStatus(VerificationStatus.APPROVED);
            bank = bankRepository.save(bank);
            govUser.setLinkedEntityId(bank.getId());
            govBank = bank;
        } else {
            govBank = existingGovBank.get();
            if (resetDemoPasswords) {
                govBank.setVerificationStatus(VerificationStatus.APPROVED);
                bankRepository.save(govBank);
            }
        }

        var existingPrivateBank = bankRepository.findByUserId(privateUser.getId());
        BloodBank privateBank;
        if (existingPrivateBank.isEmpty()) {
            BloodBank bank = new BloodBank();
            bank.setUser(privateUser);
            bank.setName(privateUser.getFullName());
            bank.setCode("RCB");
            bank.setOwnershipType(OwnershipType.PRIVATE);
            bank.setCity("Pune");
            bank.setState("Maharashtra");
            bank.setLatitude(18.5204);
            bank.setLongitude(73.8567);
            bank.setContactPhone("+91 20 4000 2200");
            bank.setContactEmail("dispatch@redcrosswb.org");
            bank.setVerificationStatus(VerificationStatus.APPROVED);
            bank = bankRepository.save(bank);
            privateUser.setLinkedEntityId(bank.getId());
            privateBank = bank;
        } else {
            privateBank = existingPrivateBank.get();
            if (resetDemoPasswords) {
                privateBank.setVerificationStatus(VerificationStatus.APPROVED);
                bankRepository.save(privateBank);
            }
        }

        seedStock(govBank, BloodGroup.O_POSITIVE, BloodComponent.PACKED_RED_BLOOD_CELLS, 42, "G1-O-PRB-001");
        seedStock(govBank, BloodGroup.O_NEGATIVE, BloodComponent.WHOLE_BLOOD, 18, "G1-O-WB-002");
        seedStock(privateBank, BloodGroup.A_POSITIVE, BloodComponent.PACKED_RED_BLOOD_CELLS, 25, "P1-A-PRB-003");
        seedStock(privateBank, BloodGroup.B_POSITIVE, BloodComponent.PLATELETS, 60, "P2-B-PLT-004");

        if (requestRepository.count() == 0 && patient != null) {
            BloodRequest sample = new BloodRequest();
            sample.setRequester(patientUser);
            sample.setRequesterType(Role.PATIENT);
            sample.setPatientName(patient.getFullName());
            sample.setBloodGroup(BloodGroup.O_POSITIVE);
            sample.setComponent(BloodComponent.PACKED_RED_BLOOD_CELLS);
            sample.setRequiredUnits(2);
            sample.setPriority(Blood.Donation.entity.RequestPriority.URGENT);
            sample.setLocation("Mumbai");
            sample.setLatitude(19.076);
            sample.setLongitude(72.8777);
            sample.setNotes("Seeded demonstration request for local development.");
            sample.setRequestDate(LocalDateTime.now());
            requestRepository.save(sample);
        }

        userRepository.saveAll(java.util.List.of(admin, patientUser, hospitalUser, govUser, privateUser));
        log.info("Seed check complete. Demo accounts use BCrypt-hashed password from configuration.");
    }

    private User account(String email, Role role, String fullName) {
        return userRepository.findByEmailIgnoreCase(email).map(user -> {
            if (resetDemoPasswords) {
                user.setPasswordHash(passwordEncoder.encode(demoPassword));
                user.setFullName(fullName);
                user.setRole(role);
                user.setAccountStatus(AccountStatus.ACTIVE);
                user = userRepository.save(user);
            }
            return user;
        }).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(demoPassword));
            user.setFullName(fullName);
            user.setRole(role);
            user.setAccountStatus(AccountStatus.ACTIVE);
            return userRepository.save(user);
        });
    }

    private void seedStock(BloodBank bank, BloodGroup group, BloodComponent component, int units, String batch) {
        if (inventoryRepository.findByBloodBankId(bank.getId(), org.springframework.data.domain.Pageable.unpaged()).stream()
                .anyMatch(i -> i.getBatchNumber().equals(batch))) return;
        InventoryItem item = new InventoryItem();
        item.setBloodBank(bank);
        item.setBloodGroup(group);
        item.setComponent(component);
        item.setBatchNumber(batch);
        item.setTotalUnits(units);
        item.setAvailableUnits(units);
        item.setCollectionDate(LocalDate.now().minusDays(7));
        item.setExpiryDate(LocalDate.now().plusDays(28));
        item.setStatus(InventoryStatus.AVAILABLE);
        item.setClinicalReleaseNote("Seeded batch - staff screening/confirmation still required.");
        inventoryRepository.save(item);
    }
}
