package Blood.Donation.service;

import Blood.Donation.dto.InventoryDtos.DonationDto;
import Blood.Donation.dto.InventoryDtos.DonationRequest;
import Blood.Donation.dto.InventoryDtos.InventoryAdjustRequest;
import Blood.Donation.dto.InventoryDtos.InventoryCreateRequest;
import Blood.Donation.dto.InventoryDtos.InventoryDto;
import Blood.Donation.dto.InventoryDtos.InventoryTransactionDto;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.Donation;
import Blood.Donation.entity.InventoryItem;
import Blood.Donation.entity.InventoryStatus;
import Blood.Donation.entity.InventoryTransaction;
import Blood.Donation.entity.InventoryTransactionType;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InsufficientInventoryException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.DonationRepository;
import Blood.Donation.repository.InventoryRepository;
import Blood.Donation.repository.InventoryTransactionRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

/** All stock changes are owner-scoped, audited and transactional. */
@Service
public class InventoryService {

    private final InventoryRepository inventoryRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final DonationRepository donationRepository;
    private final CurrentUser currentUser;
    private final NotificationService notificationService;

    public InventoryService(InventoryRepository inventoryRepository,
                            InventoryTransactionRepository transactionRepository,
                            DonationRepository donationRepository, CurrentUser currentUser,
                            NotificationService notificationService) {
        this.inventoryRepository = inventoryRepository;
        this.transactionRepository = transactionRepository;
        this.donationRepository = donationRepository;
        this.currentUser = currentUser;
        this.notificationService = notificationService;
    }

    @Transactional
    public InventoryDto addStock(InventoryCreateRequest request) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        if (request.expiryDate() != null && request.collectionDate() != null
                && request.expiryDate().isBefore(request.collectionDate())) {
            throw new InvalidRequestException("Expiry date cannot be before collection date.");
        }
        InventoryItem item = new InventoryItem();
        item.setBloodBank(bank);
        item.setBloodGroup(request.bloodGroup());
        item.setComponent(request.component());
        item.setBatchNumber(request.batchNumber().trim());
        item.setTotalUnits(request.units());
        item.setAvailableUnits(request.units());
        item.setCollectionDate(request.collectionDate());
        item.setExpiryDate(request.expiryDate());
        item.setClinicalReleaseNote(request.clinicalReleaseNote());
        item.setStatus(InventoryStatus.AVAILABLE);
        item = inventoryRepository.save(item);

        recordTransaction(item, bank, InventoryTransactionType.STOCK_ADDED, request.units(),
                "New batch " + item.getBatchNumber(), currentUser.require());
        return toDto(item, true);
    }

    /** Signed delta. Pessimistic lock + range check prevent negative or double deductions. */
    @Transactional
    public InventoryDto adjust(Long id, InventoryAdjustRequest request) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        InventoryItem item = ownedItemForUpdate(id, bank);
        int delta = request.unitsDelta();
        long next = (long) item.getAvailableUnits() + delta;
        if (next < 0) {
            throw new InsufficientInventoryException("Adjustment would make available stock negative.");
        }
        int unreservedMaximum = item.getTotalUnits() - item.getReservedUnits();
        if (next > unreservedMaximum) {
            throw new InvalidRequestException("Adjustment exceeds the unreserved units in this batch.");
        }
        item.setAvailableUnits((int) next);
        if (request.status() != null) item.setStatus(request.status());
        if (request.expiryDate() != null) item.setExpiryDate(request.expiryDate());
        if (request.clinicalReleaseNote() != null) item.setClinicalReleaseNote(request.clinicalReleaseNote());
        item = inventoryRepository.save(item);

        recordTransaction(item, bank, InventoryTransactionType.STOCK_ADJUSTED, delta,
                request.reason(), currentUser.require());
        return toDto(item, true);
    }

    /** Marks the whole batch unavailable without touching reserved units. */
    @Transactional
    public InventoryDto markExpired(Long id, String reason) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        InventoryItem item = ownedItemForUpdate(id, bank);
        int removed = item.getAvailableUnits();
        item.setAvailableUnits(0);
        item.setStatus(InventoryStatus.EXPIRED);
        item = inventoryRepository.save(item);
        recordTransaction(item, bank, InventoryTransactionType.MARKED_EXPIRED, -removed,
                reason == null ? "Batch marked expired" : reason, currentUser.require());
        return toDto(item, true);
    }

    @Transactional(readOnly = true)
    public Page<InventoryDto> myStock(Pageable pageable) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        return inventoryRepository.findByBloodBankId(bank.getId(), pageable).map(i -> toDto(i, true));
    }

    /** Other signed-in users see reported stock but not the internal clinical note. */
    @Transactional(readOnly = true)
    public Page<InventoryDto> sharedStock(Pageable pageable, BloodGroup group,
                                          BloodComponent component, Integer minUnits) {
        return inventoryRepository.findShared(group, component, minUnits, pageable)
                .map(i -> toDto(i, false));
    }

    @Transactional(readOnly = true)
    public Page<InventoryDto> bankStock(Long bankId, Pageable pageable) {
        return inventoryRepository.findByBloodBankId(bankId, pageable).map(i -> toDto(i, false));
    }

    /** Recording a donation creates a new, separately audited stock batch. */
    @Transactional
    public DonationDto recordDonation(DonationRequest request) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        User staff = currentUser.require();

        Donation donation = new Donation();
        donation.setBloodBank(bank);
        donation.setDonorName(request.donorName().trim());
        donation.setBloodGroup(request.bloodGroup());
        donation.setComponent(request.component());
        donation.setUnits(request.units());
        donation.setDonationDate(request.donationDate());
        donation.setNotes(request.notes());
        donation.setCollectedBy(staff);
        donation = donationRepository.save(donation);

        InventoryItem item = new InventoryItem();
        item.setBloodBank(bank);
        item.setBloodGroup(request.bloodGroup());
        item.setComponent(request.component());
        item.setBatchNumber("DON-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        item.setTotalUnits(request.units());
        item.setAvailableUnits(request.units());
        item.setCollectionDate(request.donationDate());
        item.setStatus(InventoryStatus.AVAILABLE);
        // No expiry or clinical suitability is assumed here: qualified staff must confirm both.
        item.setClinicalReleaseNote("Donation recorded - requires clinical screening before release.");
        item = inventoryRepository.save(item);

        recordTransaction(item, bank, InventoryTransactionType.DONATION_RECORDED, request.units(),
                "Donation " + donation.getId() + " from " + donation.getDonorName(), staff);
        notificationService.notifyAdmins(Blood.Donation.entity.NotificationType.DONATION_RECORDED,
                "Donation recorded at " + bank.getName() + " (batch " + item.getBatchNumber() + ").",
                null);
        return new DonationDto(donation.getId(), bank.getId(), donation.getDonorName(),
                donation.getBloodGroup(), donation.getComponent(), donation.getUnits(),
                donation.getDonationDate(), donation.getNotes(), donation.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public Page<DonationDto> donations(Pageable pageable) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        return donationRepository.findByBloodBankId(bank.getId(), pageable).map(d ->
                new DonationDto(d.getId(), d.getBloodBank().getId(), d.getDonorName(), d.getBloodGroup(),
                        d.getComponent(), d.getUnits(), d.getDonationDate(), d.getNotes(), d.getCreatedAt()));
    }

    @Transactional(readOnly = true)
    public Page<InventoryTransactionDto> transactions(Pageable pageable) {
        BloodBank bank = currentUser.requireOwnedBloodBank();
        return transactionRepository.findByBloodBankId(bank.getId(), pageable)
                .map(this::toDto);
    }

    /**
     * Public aggregate availability. Requires no user and exposes only totals
     * per blood group - never facility, batch, note or patient information.
     */
    @Transactional(readOnly = true)
    public Blood.Donation.dto.InventoryDtos.PublicAvailabilityDto publicAvailability() {
        java.util.Map<String, Integer> byGroup = new java.util.LinkedHashMap<>();
        int total = 0;
        for (Object[] row : inventoryRepository.sumAvailableUnitsByBloodGroup()) {
            BloodGroup group = (BloodGroup) row[0];
            long units = row[1] == null ? 0L : ((Number) row[1]).longValue();
            byGroup.put(group.getLabel(), (int) Math.max(0, Math.min(Integer.MAX_VALUE, units)));
            total += (int) Math.max(0, Math.min(Integer.MAX_VALUE, units));
        }
        return new Blood.Donation.dto.InventoryDtos.PublicAvailabilityDto(
                total, byGroup, java.time.LocalDateTime.now());
    }

    private InventoryItem ownedItemForUpdate(Long id, BloodBank bank) {
        InventoryItem item = inventoryRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory batch not found."));
        if (!item.getBloodBank().getId().equals(bank.getId())) {
            // A government bank cannot edit a private bank's stock, and vice versa.
            throw new ForbiddenAccessException("This stock belongs to another blood bank.");
        }
        return item;
    }

    private void recordTransaction(InventoryItem item, BloodBank bank, InventoryTransactionType type,
                                   int delta, String reason, User staff) {
        InventoryTransaction transaction = new InventoryTransaction();
        transaction.setInventoryItem(item);
        transaction.setBloodBank(bank);
        transaction.setType(type);
        transaction.setUnitsDelta(delta);
        transaction.setReason(reason);
        transaction.setPerformedBy(staff);
        transactionRepository.save(transaction);
    }

    private InventoryDto toDto(InventoryItem i, boolean includeClinicalNote) {
        String note = includeClinicalNote ? i.getClinicalReleaseNote() : null;
        return new InventoryDto(i.getId(), i.getBloodBank().getId(), i.getBloodBank().getName(),
                i.getBloodBank().getOwnershipType() == null ? null : i.getBloodBank().getOwnershipType().getLabel(),
                i.getBloodGroup(), i.getComponent(), i.getBatchNumber(), i.getTotalUnits(),
                i.getAvailableUnits(), i.getReservedUnits(), i.getCollectionDate(), i.getExpiryDate(),
                i.getStatus(), i.getLastUpdated(), note);
    }

    private InventoryTransactionDto toDto(InventoryTransaction t) {
        return new InventoryTransactionDto(t.getId(), t.getInventoryItem().getId(),
                t.getBloodBank().getId(), t.getType(), t.getUnitsDelta(), t.getReason(),
                t.getPerformedBy() == null ? "system" : t.getPerformedBy().getEmail(), t.getCreatedAt());
    }
}
