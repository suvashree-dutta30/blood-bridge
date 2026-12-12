package Blood.Donation.service;

import Blood.Donation.dto.RequestDtos.AssignBankRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestCreateRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.dto.RequestDtos.RequestStatusUpdateRequest;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.BloodRequest;
import Blood.Donation.entity.InventoryItem;
import Blood.Donation.entity.InventoryStatus;
import Blood.Donation.entity.InventoryTransaction;
import Blood.Donation.entity.InventoryTransactionType;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.RequestAllocation;
import Blood.Donation.entity.RequestPriority;
import Blood.Donation.entity.RequestStatus;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InsufficientInventoryException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.BloodRequestRepository;
import Blood.Donation.repository.InventoryRepository;
import Blood.Donation.repository.InventoryTransactionRepository;
import Blood.Donation.repository.RequestAllocationRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Request lifecycle and stock reservation. Every modifying method is @Transactional
 * and locks the request row, so two staff members cannot approve the same request
 * twice or deduct the same batch concurrently.
 */
@Service
public class BloodRequestService {

    private final BloodRequestRepository requestRepository;
    private final BloodBankRepository bankRepository;
    private final InventoryRepository inventoryRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final RequestAllocationRepository allocationRepository;
    private final NotificationService notificationService;
    private final CurrentUser currentUser;

    public BloodRequestService(BloodRequestRepository requestRepository, BloodBankRepository bankRepository,
                               InventoryRepository inventoryRepository,
                               InventoryTransactionRepository transactionRepository,
                               RequestAllocationRepository allocationRepository,
                               NotificationService notificationService, CurrentUser currentUser) {
        this.requestRepository = requestRepository;
        this.bankRepository = bankRepository;
        this.inventoryRepository = inventoryRepository;
        this.transactionRepository = transactionRepository;
        this.allocationRepository = allocationRepository;
        this.notificationService = notificationService;
        this.currentUser = currentUser;
    }

    @Transactional
    public BloodRequestDto create(BloodRequestCreateRequest request) {
        User requester = currentUser.require();
        if (requester.getRole() != Role.PATIENT && requester.getRole() != Role.HOSPITAL) {
            throw new ForbiddenAccessException("Only patients and hospitals can create blood requests.");
        }
        BloodRequest entity = new BloodRequest();
        entity.setRequester(requester);
        entity.setRequesterType(requester.getRole());
        entity.setPatientName(request.patientName() != null ? request.patientName() : requester.getFullName());
        entity.setBloodGroup(request.bloodGroup());
        entity.setComponent(request.component());
        entity.setRequiredUnits(request.requiredUnits());
        entity.setPriority(request.priority() == null ? RequestPriority.SCHEDULED_REQUIREMENT : request.priority());
        entity.setRequiredAt(request.requiredAt());
        entity.setLocation(request.location());
        entity.setLatitude(request.latitude());
        entity.setLongitude(request.longitude());
        entity.setNotes(request.notes());
        entity.setStatus(RequestStatus.PENDING);
        entity = requestRepository.save(entity);

        String message = "New blood request #" + entity.getId() + " for "
                + entity.getBloodGroup().getLabel() + " x" + entity.getRequiredUnits()
                + " from " + requester.getFullName() + ".";
        notificationService.notifyRole(Role.GOVERNMENT_BLOOD_BANK, NotificationType.REQUEST_CREATED, message, entity.getId());
        notificationService.notifyRole(Role.PRIVATE_BLOOD_BANK, NotificationType.REQUEST_CREATED, message, entity.getId());
        notificationService.notifyAdmins(NotificationType.REQUEST_CREATED, message, entity.getId());
        return toDto(entity);
    }

    @Transactional(readOnly = true)
    public BloodRequestDto get(Long id) {
        BloodRequest request = find(id);
        requireCanView(request, currentUser.require());
        return toDto(request);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> myRequests(Pageable pageable) {
        User requester = currentUser.require();
        return requestRepository.findByRequesterId(requester.getId(), pageable).map(BloodRequestService::toDto);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> history(Pageable pageable) {
        return myRequests(pageable);
    }

    @Transactional(readOnly = true)
    public Page<BloodRequestDto> list(Pageable pageable, RequestStatus status) {
        User caller = currentUser.require();
        if (caller.getRole() != Role.ADMIN && !caller.getRole().isBloodBank()) {
            throw new ForbiddenAccessException("Only staff can list all requests.");
        }
        return requestRepository.search(null, status, pageable).map(BloodRequestService::toDto);
    }

    /** Assigning a request to a bank moves it to UNDER_REVIEW. */
    @Transactional
    public BloodRequestDto assign(Long id, AssignBankRequest request) {
        User caller = currentUser.require();
        BloodBank bank = findBank(request.bloodBankId());
        requireStaffForBank(caller, bank);
        BloodRequest entity = findForUpdate(id);
        requireOpen(entity);
        entity.setAssignedBloodBank(bank);
        entity.setStatus(RequestStatus.UNDER_REVIEW);
        entity.setProcessedAt(LocalDateTime.now());
        entity.setProcessedBy(caller.getEmail());
        entity = requestRepository.save(entity);
        notificationService.notify(entity.getRequester(), NotificationType.REQUEST_UNDER_REVIEW,
                "Request #" + entity.getId() + " is under review by " + bank.getName() + ".", entity.getId());
        return toDto(entity);
    }

    /** Approve reserves stock. It never emits or releases blood for transfusion. */
    @Transactional
    public BloodRequestDto approve(Long id) {
        User caller = currentUser.require();
        BloodRequest request = findForUpdate(id);
        BloodBank bank = requireStaffForAssignedBank(caller, request);
        requireOpen(request);
        int needed = request.getRequiredUnits() - request.getReservedUnits();
        if (needed <= 0) {
            throw new InvalidRequestException("This request has no remaining units to approve.");
        }

        List<InventoryItem> eligible = inventoryRepository
                .findByBloodBankIdAndBloodGroupAndComponentAndStatus(
                        bank.getId(), request.getBloodGroup(), request.getComponent(), InventoryStatus.AVAILABLE)
                .stream().sorted(Comparator.comparing(InventoryItem::getExpiryDate,
                        Comparator.nullsLast(Comparator.naturalOrder()))).toList();
        int available = eligible.stream().mapToInt(InventoryItem::getAvailableUnits).sum();
        if (available < needed) {
            throw new InsufficientInventoryException("Only " + available + " reported units available; "
                    + needed + " required at " + bank.getName() + ". Suggest other banks or coordinate manually.");
        }

        int remaining = needed;
        for (InventoryItem candidate : eligible) {
            if (remaining == 0) break;
            InventoryItem item = inventoryRepository.findByIdForUpdate(candidate.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Inventory batch disappeared."));
            int take = Math.min(remaining, item.getAvailableUnits());
            if (take <= 0) continue;
            item.setAvailableUnits(item.getAvailableUnits() - take);
            item.setReservedUnits(item.getReservedUnits() + take);
            if (item.getAvailableUnits() == 0) item.setStatus(InventoryStatus.RESERVED);
            inventoryRepository.save(item);

            RequestAllocation allocation = new RequestAllocation();
            allocation.setBloodRequest(request);
            allocation.setInventoryItem(item);
            allocation.setBloodBank(bank);
            allocation.setUnits(take);
            allocationRepository.save(allocation);

            InventoryTransaction transaction = new InventoryTransaction();
            transaction.setInventoryItem(item);
            transaction.setBloodBank(bank);
            transaction.setType(InventoryTransactionType.RESERVED);
            transaction.setUnitsDelta(-take);
            transaction.setReason("Reserved for request #" + request.getId());
            transaction.setPerformedBy(caller);
            transactionRepository.save(transaction);
            remaining -= take;
        }
        // Stock may have been consumed between the availability check above and
        // the pessimistic locks. Never approve a request that was only partly reserved.
        // Throwing here rolls back every partial reservation made in this transaction.
        if (remaining > 0) {
            throw new InsufficientInventoryException(
                    "Stock changed during approval; only " + (needed - remaining) + " of "
                            + needed + " units could be reserved. Please retry.");
        }

        request.setReservedUnits(request.getReservedUnits() + needed);
        request.setStatus(RequestStatus.APPROVED);
        request.setApprovedAt(LocalDateTime.now());
        request.setProcessedAt(LocalDateTime.now());
        request.setProcessedBy(caller.getEmail());
        request = requestRepository.save(request);
        notificationService.notify(request.getRequester(), NotificationType.REQUEST_APPROVED,
                "Request #" + request.getId() + " approved; " + needed + " units reserved at "
                        + bank.getName() + ". Clinical release still requires authorised staff.", request.getId());
        return toDto(request);
    }

    @Transactional
    public BloodRequestDto reject(Long id, String reason) {
        User caller = currentUser.require();
        BloodRequest request = findForUpdate(id);
        requireStaffForAssignedBank(caller, request);
        requireOpen(request);
        request.setStatus(RequestStatus.REJECTED);
        request.setRejectionReason(reason == null ? "Not specified" : reason);
        request.setProcessedAt(LocalDateTime.now());
        request.setProcessedBy(caller.getEmail());
        request = requestRepository.save(request);
        notificationService.notify(request.getRequester(), NotificationType.REQUEST_REJECTED,
                "Request #" + request.getId() + " was rejected: " + request.getRejectionReason(), request.getId());
        return toDto(request);
    }

    @Transactional
    public BloodRequestDto cancel(Long id) {
        User caller = currentUser.require();
        BloodRequest request = findForUpdate(id);
        if (!Objects.equals(request.getRequester().getId(), caller.getId())) {
            throw new ForbiddenAccessException("Only the requester can cancel this request.");
        }
        requireOpen(request);
        request.setStatus(RequestStatus.CANCELLED);
        request = requestRepository.save(request);
        notificationService.notifyAdmins(NotificationType.REQUEST_STATUS_CHANGED,
                "Request #" + request.getId() + " was cancelled by " + caller.getFullName() + ".", request.getId());
        return toDto(request);
    }

    /** Converts reserved units into issued units. Still requires staff handover checks. */
    @Transactional
    public BloodRequestDto fulfill(Long id) {
        User caller = currentUser.require();
        BloodRequest request = findForUpdate(id);
        BloodBank bank = requireStaffForAssignedBank(caller, request);
        if (request.getStatus() != RequestStatus.APPROVED) {
            throw new InvalidRequestException("Only an approved request can be fulfilled.");
        }
        List<RequestAllocation> allocations = allocationRepository.findByBloodRequestId(id);
        if (allocations.isEmpty()) {
            throw new InvalidRequestException("No stock is reserved for this request.");
        }
        for (RequestAllocation allocation : allocations) {
            if (allocation.getStatus().equals("ISSUED")) continue;
            InventoryItem item = inventoryRepository.findByIdForUpdate(allocation.getInventoryItem().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reserved batch not found."));
            int units = allocation.getUnits();
            item.setReservedUnits(Math.max(0, item.getReservedUnits() - units));
            item.setTotalUnits(Math.max(0, item.getTotalUnits() - units));
            if (item.getReservedUnits() == 0 && item.getAvailableUnits() == 0) {
                item.setStatus(InventoryStatus.DEPLETED);
            }
            inventoryRepository.save(item);

            InventoryTransaction transaction = new InventoryTransaction();
            transaction.setInventoryItem(item);
            transaction.setBloodBank(bank);
            transaction.setType(InventoryTransactionType.ISSUED);
            transaction.setUnitsDelta(-units);
            transaction.setReason("Issued for request #" + request.getId());
            transaction.setPerformedBy(caller);
            transactionRepository.save(transaction);

            allocation.setStatus("ISSUED");
            allocationRepository.save(allocation);
        }
        request.setStatus(RequestStatus.FULFILLED);
        request.setFulfilledAt(LocalDateTime.now());
        request = requestRepository.save(request);
        notificationService.notify(request.getRequester(), NotificationType.REQUEST_FULFILLED,
                "Request #" + request.getId() + " is fulfilled. Collect/confirm with authorised staff.", request.getId());
        return toDto(request);
    }

    /** Generic status endpoint for status changes that do not move stock. */
    @Transactional
    public BloodRequestDto updateStatus(Long id, RequestStatusUpdateRequest request) {
        return switch (request.status()) {
            case UNDER_REVIEW -> assignIfUnassigned(id);
            case APPROVED -> approve(id);
            case REJECTED -> reject(id, request.reason());
            case FULFILLED -> fulfill(id);
            case CANCELLED -> cancel(id);
            case PENDING -> throw new InvalidRequestException("A request cannot be moved back to PENDING.");
        };
    }

    private BloodRequestDto assignIfUnassigned(Long id) {
        BloodRequest request = findForUpdate(id);
        if (request.getAssignedBloodBank() != null) return toDto(request);
        User caller = currentUser.require();
        BloodBank bank = caller.getRole().isBloodBank()
                ? bankRepository.findByUserId(caller.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Blood bank profile not found."))
                : bankRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("No blood bank is registered."));
        return assign(id, new AssignBankRequest(bank.getId()));
    }

    private void requireCanView(BloodRequest request, User caller) {
        if (caller.getRole() == Role.ADMIN) return;
        if (Objects.equals(request.getRequester().getId(), caller.getId())) return;
        if (caller.getRole().isBloodBank() && request.getAssignedBloodBank() != null
                && Objects.equals(request.getAssignedBloodBank().getId(),
                    bankRepository.findByUserId(caller.getId()).map(BloodBank::getId).orElse(null))) return;
        // Being another hospital is NOT permission: patient names, notes and
        // location on a request belong to the requester and assigned bank only.
        throw new ForbiddenAccessException("You cannot view this request.");
    }

    private void requireOpen(BloodRequest request) {
        if (request.getStatus() != RequestStatus.PENDING && request.getStatus() != RequestStatus.UNDER_REVIEW) {
            throw new InvalidRequestException("Request is already " + request.getStatus()
                    + " and cannot be processed again.");
        }
    }

    private BloodBank requireStaffForAssignedBank(User caller, BloodRequest request) {
        if (request.getAssignedBloodBank() == null) {
            throw new InvalidRequestException("Assign a blood bank to the request first.");
        }
        return requireStaffForBank(caller, request.getAssignedBloodBank());
    }

    private BloodBank requireStaffForBank(User caller, BloodBank bank) {
        if (caller.getRole() == Role.ADMIN) return bank;
        if (!caller.getRole().isBloodBank()) {
            throw new ForbiddenAccessException("Only blood bank staff or administrators can process requests.");
        }
        BloodBank owned = bankRepository.findByUserId(caller.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank profile not found."));
        if (!owned.getId().equals(bank.getId())) {
            throw new ForbiddenAccessException("This request is assigned to another blood bank.");
        }
        return bank;
    }

    private BloodRequest find(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found."));
    }

    private BloodRequest findForUpdate(Long id) {
        return requestRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood request not found."));
    }

    private BloodBank findBank(Long id) {
        return bankRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found."));
    }

    public static BloodRequestDto toDto(BloodRequest r) {
        BloodBank bank = r.getAssignedBloodBank();
        return new BloodRequestDto(r.getId(), r.getRequester().getId(), r.getRequesterType(),
                r.getPatientName(), r.getBloodGroup(), r.getComponent(), r.getRequiredUnits(),
                r.getReservedUnits(), r.getPriority(), r.getRequiredAt(), r.getRequestDate(),
                r.getLocation(), r.getLatitude(), r.getLongitude(), r.getStatus(),
                bank == null ? null : bank.getId(), bank == null ? null : bank.getName(),
                r.getRejectionReason(), r.getApprovedAt(), r.getFulfilledAt(), r.getNotes());
    }
}
