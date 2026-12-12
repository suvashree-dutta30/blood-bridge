package Blood.Donation.service;

import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryDto;
import Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectoryCreateRequest;
import Blood.Donation.entity.FacilityDirectory;
import Blood.Donation.entity.FacilityType;
import Blood.Donation.entity.Hospital;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.VerificationStatus;
import Blood.Donation.exception.DuplicateResourceException;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.FacilityDirectoryRepository;
import Blood.Donation.repository.HospitalRepository;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service for the public facility directory.
 * Public (authenticated) users see APPROVED records only.
 * Administrators (Role.ADMIN) can retrieve PENDING records through dedicated methods.
 */
@Service
public class FacilityDirectoryService {

    private final FacilityDirectoryRepository directoryRepository;
    private final HospitalRepository hospitalRepository;
    private final BloodBankRepository bloodBankRepository;
    private final CurrentUser currentUser;

    public FacilityDirectoryService(FacilityDirectoryRepository directoryRepository,
                                    HospitalRepository hospitalRepository,
                                    BloodBankRepository bloodBankRepository,
                                    CurrentUser currentUser) {
        this.directoryRepository = directoryRepository;
        this.hospitalRepository = hospitalRepository;
        this.bloodBankRepository = bloodBankRepository;
        this.currentUser = currentUser;
    }

    /**
     * Get all APPROVED directory records, paginated.
     * Accessible to any authenticated user.
     */
    @Transactional(readOnly = true)
    public Page<FacilityDirectoryDto> getApproved(Pageable pageable) {
        return directoryRepository.findByVerificationStatus(VerificationStatus.APPROVED, pageable)
                .map(this::toDto);
    }

    /**
     * Public directory: APPROVED and PENDING records (never REJECTED), with
     * optional filters. Each record carries its verification status so callers
     * can label unverified entries instead of hiding them.
     */
    @Transactional(readOnly = true)
    public Page<FacilityDirectoryDto> getPublicDirectory(FacilityType type, VerificationStatus status,
                                                         String district, String query, Pageable pageable) {
        String cleanDistrict = blankToNull(district);
        String cleanQuery = blankToNull(query);
        return directoryRepository.searchPublic(type, status, cleanDistrict, cleanQuery, pageable)
                .map(this::toDto);
    }

    /** Public aggregate counts by type/status plus district coverage. */
    @Transactional(readOnly = true)
    public Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectorySummaryDto summary() {
        long[] hospital = new long[2]; // pending, approved
        long[] bank = new long[2];
        for (Object[] row : directoryRepository.countByTypeAndStatus()) {
            FacilityType type = (FacilityType) row[0];
            VerificationStatus status = (VerificationStatus) row[1];
            long count = row[2] == null ? 0L : ((Number) row[2]).longValue();
            long[] target = type == FacilityType.HOSPITAL ? hospital : bank;
            if (status == VerificationStatus.APPROVED) target[1] += count;
            else if (status == VerificationStatus.PENDING) target[0] += count;
        }
        java.util.List<Blood.Donation.dto.FacilityDirectoryDtos.DistrictCount> districts =
                directoryRepository.countByDistrict().stream()
                        .map(row -> new Blood.Donation.dto.FacilityDirectoryDtos.DistrictCount(
                                row[0] == null ? "Unknown" : (String) row[0],
                                row[1] == null ? 0L : ((Number) row[1]).longValue()))
                        .toList();

        // District-wise split by facility type, merged into one entry per district.
        java.util.Map<String, long[]> byDistrict = new java.util.LinkedHashMap<>();
        for (Object[] row : directoryRepository.countByDistrictAndType()) {
            String district = row[0] == null ? "Unknown" : (String) row[0];
            FacilityType type = (FacilityType) row[1];
            long count = row[2] == null ? 0L : ((Number) row[2]).longValue();
            long[] target = byDistrict.computeIfAbsent(district, key -> new long[2]);
            if (type == FacilityType.HOSPITAL) target[0] += count; else target[1] += count;
        }
        java.util.List<Blood.Donation.dto.FacilityDirectoryDtos.DistrictTypeCount> districtBreakdown =
                byDistrict.entrySet().stream()
                        .map(entry -> new Blood.Donation.dto.FacilityDirectoryDtos.DistrictTypeCount(
                                entry.getKey(), entry.getValue()[0], entry.getValue()[1]))
                        .sorted(java.util.Comparator.comparingLong(
                                (Blood.Donation.dto.FacilityDirectoryDtos.DistrictTypeCount d) -> d.hospitals() + d.bloodBanks()).reversed())
                        .toList();

        return new Blood.Donation.dto.FacilityDirectoryDtos.FacilityDirectorySummaryDto(
                new Blood.Donation.dto.FacilityDirectoryDtos.StatusCounts(
                        hospital[0] + hospital[1], hospital[1], hospital[0]),
                new Blood.Donation.dto.FacilityDirectoryDtos.StatusCounts(
                        bank[0] + bank[1], bank[1], bank[0]),
                districts, districtBreakdown);
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    /**
     * Get an APPROVED directory record by ID.
     * Accessible to any authenticated user.
     * Throws ResourceNotFoundException if not found or not APPROVED.
     */
    @Transactional(readOnly = true)
    public FacilityDirectoryDto getApproved(Long id) {
        FacilityDirectory dir = directoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Facility directory record not found."));
        if (dir.getVerificationStatus() != VerificationStatus.APPROVED) {
            throw new ResourceNotFoundException("Facility directory record not found.");
        }
        return toDto(dir);
    }

    /**
     * Get all directory records (including PENDING and REJECTED).
     * Accessible to ADMIN only.
     */
    @Transactional(readOnly = true)
    public Page<FacilityDirectoryDto> getAll(Pageable pageable) {
        currentUser.requireAdmin();
        return directoryRepository.findAll(pageable).map(this::toDto);
    }

    /**
     * Get all PENDING directory records.
     * Accessible to ADMIN only.
     */
    @Transactional(readOnly = true)
    public Page<FacilityDirectoryDto> getPending(Pageable pageable) {
        currentUser.requireAdmin();
        return directoryRepository.findByVerificationStatus(VerificationStatus.PENDING, pageable)
                .map(this::toDto);
    }

    /**
     * Create a new directory record.
     * Performs duplicate detection before inserting.
     * Accessible to ADMIN only.
     */
    @Transactional
    public FacilityDirectoryDto create(FacilityDirectoryCreateRequest request) {
        currentUser.requireAdmin();

        // Duplicate check 1: exact source + source record ID
        if (request.sourceRecordId() != null) {
            if (directoryRepository.findByDataSourceAndSourceRecordId(
                    request.dataSource(), request.sourceRecordId()).isPresent()) {
                throw new DuplicateResourceException(
                        "A directory record with data source '" + request.dataSource()
                                + "' and source record ID '" + request.sourceRecordId()
                                + "' already exists.");
            }
        }

        // Duplicate check 2: normalised name + address + state
        if (request.address() != null) {
            List<FacilityDirectory> existing = directoryRepository
                    .findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                            request.name(), request.address(), request.state());
            if (!existing.isEmpty()) {
                throw new DuplicateResourceException(
                        "A directory record with the same name, address and state already exists.");
            }
        }

        // Duplicate check 3: normalised name + city + state (fallback when address missing)
        List<FacilityDirectory> existingByCity = directoryRepository
                .findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(
                        request.name(), request.city(), request.state());
        if (!existingByCity.isEmpty()) {
            throw new DuplicateResourceException(
                    "A directory record with the same name, city and state already exists.");
        }

        // Validate: not both linked
        // (This is validated at the entity level via @Check, but we can also check here
        // if needed. For create, neither linked ID is provided in the DTO, so it's safe.)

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

        dir = directoryRepository.save(dir);
        return toDto(dir);
    }

    /**
     * Verify (approve/reject) a directory record.
     * Accessible to ADMIN only.
     */
    @Transactional
    public FacilityDirectoryDto verify(Long id, VerificationStatus status) {
        currentUser.requireAdmin();
        FacilityDirectory dir = directoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Facility directory record not found."));
        dir.setVerificationStatus(status);
        return toDto(directoryRepository.save(dir));
    }

    /**
     * Link a directory record to an existing hospital.
     * Accessible to ADMIN only.
     * Throws if already linked to a blood bank.
     */
    @Transactional
    public FacilityDirectoryDto linkToHospital(Long directoryId, Long hospitalId) {
        currentUser.requireAdmin();
        FacilityDirectory dir = directoryRepository.findById(directoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Facility directory record not found."));
        if (dir.getLinkedBloodBank() != null) {
            throw new InvalidRequestException(
                    "Directory record is already linked to a blood bank. Cannot also link to a hospital.");
        }
        Hospital hospital = hospitalRepository.findById(hospitalId)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found with id: " + hospitalId));
        dir.setLinkedHospital(hospital);
        return toDto(directoryRepository.save(dir));
    }

    /**
     * Link a directory record to an existing blood bank.
     * Accessible to ADMIN only.
     * Throws if already linked to a hospital.
     */
    @Transactional
    public FacilityDirectoryDto linkToBloodBank(Long directoryId, Long bloodBankId) {
        currentUser.requireAdmin();
        FacilityDirectory dir = directoryRepository.findById(directoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Facility directory record not found."));
        if (dir.getLinkedHospital() != null) {
            throw new InvalidRequestException(
                    "Directory record is already linked to a hospital. Cannot also link to a blood bank.");
        }
        BloodBank bloodBank = bloodBankRepository.findById(bloodBankId)
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found with id: " + bloodBankId));
        dir.setLinkedBloodBank(bloodBank);
        return toDto(directoryRepository.save(dir));
    }

    /**
     * Check whether a directory record is a duplicate candidate by source + source record ID.
     * Returns true if a record with the same source and sourceRecordId already exists.
     */
    @Transactional(readOnly = true)
    public boolean existsBySourceAndRecordId(String dataSource, String sourceRecordId) {
        if (sourceRecordId == null) {
            return false;
        }
        return directoryRepository.findByDataSourceAndSourceRecordId(dataSource, sourceRecordId).isPresent();
    }

    /**
     * Check whether a directory record is a duplicate candidate by name + address + state.
     */
    @Transactional(readOnly = true)
    public boolean existsByNameAddressState(String name, String address, String state) {
        if (address == null) {
            return false;
        }
        return !directoryRepository.findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(
                name, address, state).isEmpty();
    }

    /**
     * Check whether a directory record is a duplicate candidate by name + city + state.
     */
    @Transactional(readOnly = true)
    public boolean existsByNameCityState(String name, String city, String state) {
        return !directoryRepository.findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(
                name, city, state).isEmpty();
    }

    private FacilityDirectoryDto toDto(FacilityDirectory dir) {
        return new FacilityDirectoryDto(
                dir.getId(),
                dir.getFacilityType(),
                dir.getName(),
                dir.getAddress(),
                dir.getCity(),
                dir.getDistrict(),
                dir.getState(),
                dir.getLatitude(),
                dir.getLongitude(),
                dir.getContactPhone(),
                dir.getContactEmail(),
                dir.getDataSource(),
                dir.getSourceRecordId(),
                dir.getImportedAt(),
                dir.getVerificationStatus(),
                dir.getLinkedHospital() != null ? dir.getLinkedHospital().getId() : null,
                dir.getLinkedBloodBank() != null ? dir.getLinkedBloodBank().getId() : null
        );
    }
}
