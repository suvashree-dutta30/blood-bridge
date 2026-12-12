package Blood.Donation.service;

import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.dto.RequestDtos.QueueItemDto;
import Blood.Donation.entity.BloodBank;
import Blood.Donation.entity.BloodRequest;
import Blood.Donation.entity.NotificationType;
import Blood.Donation.entity.RequestStatus;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ForbiddenAccessException;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.BloodBankRepository;
import Blood.Donation.repository.BloodRequestRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * DSA priority queue.
 *
 * HOW IT WORKS
 * 1. MySQL is the permanent source of truth. Nothing is only in memory.
 * 2. On every call we read all PENDING / UNDER_REVIEW rows from MySQL.
 * 3. Sorting = (priority rank ascending) then (requestDate ascending).
 *    That gives emergency-first processing and FIFO inside the same rank.
 * 4. claimNext() walks that order, re-reads each row with a pessimistic write
 *    lock, re-checks its status, and marks it UNDER_REVIEW with processedBy.
 *    The lock + status check mean the same request is never processed twice.
 * 5. Priority ordering is a work list only. A qualified, authorised staff
 *    member must still review, approve and release blood.
 */
@Service
public class PriorityQueueService {

    private static final Comparator<BloodRequest> ORDER =
            Comparator.comparingInt((BloodRequest r) -> r.getPriority().getRank())
                    .thenComparing(r -> r.getRequestDate(), Comparator.nullsLast(Comparator.naturalOrder()));

    private final BloodRequestRepository requestRepository;
    private final BloodBankRepository bankRepository;
    private final NotificationService notificationService;
    private final CurrentUser currentUser;

    public PriorityQueueService(BloodRequestRepository requestRepository, BloodBankRepository bankRepository,
                                NotificationService notificationService, CurrentUser currentUser) {
        this.requestRepository = requestRepository;
        this.bankRepository = bankRepository;
        this.notificationService = notificationService;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public List<QueueItemDto> queue() {
        List<BloodRequest> sorted = new ArrayList<>(requestRepository.findByStatusIn(
                List.of(RequestStatus.PENDING, RequestStatus.UNDER_REVIEW)));
        sorted.sort(ORDER);
        List<QueueItemDto> result = new ArrayList<>();
        for (int i = 0; i < sorted.size(); i++) {
            BloodRequest r = sorted.get(i);
            result.add(new QueueItemDto(r.getId(), r.getBloodGroup(), r.getComponent(),
                    r.getRequiredUnits(), r.getPriority(), r.getStatus(), r.getRequestDate(),
                    r.getLocation(), i + 1, true));
        }
        return result;
    }

    /** Claims the highest-priority, oldest open request for a staff member/bank. */
    @Transactional
    public BloodRequestDto claimNext(Long bankId) {
        User caller = currentUser.require();
        BloodBank bank = resolveBank(caller, bankId);
        // Use the same priority ordering as queue(): emergency first, then FIFO.
        List<BloodRequest> candidates = new ArrayList<>(requestRepository.findByStatusIn(
                List.of(RequestStatus.PENDING, RequestStatus.UNDER_REVIEW)));
        candidates.sort(ORDER);
        for (BloodRequest candidate : candidates) {
            BloodRequest locked = requestRepository.findByIdForUpdate(candidate.getId()).orElse(null);
            if (locked == null || (locked.getStatus() != RequestStatus.PENDING
                    && locked.getStatus() != RequestStatus.UNDER_REVIEW)) continue;
            if (locked.getAssignedBloodBank() != null
                    && !locked.getAssignedBloodBank().getId().equals(bank.getId())) continue;
            // A request already claimed by another staff member is skipped.
            if (locked.getProcessedAt() != null && locked.getStatus() == RequestStatus.UNDER_REVIEW) continue;

            locked.setAssignedBloodBank(bank);
            locked.setStatus(RequestStatus.UNDER_REVIEW);
            locked.setProcessedAt(LocalDateTime.now());
            locked.setProcessedBy(caller.getEmail());
            locked = requestRepository.save(locked);
            notificationService.notify(locked.getRequester(), NotificationType.REQUEST_UNDER_REVIEW,
                    "Request #" + locked.getId() + " is now under review by " + bank.getName() + ".", locked.getId());
            return BloodRequestService.toDto(locked);
        }
        throw new ResourceNotFoundException("No open request is available to claim.");
    }

    private BloodBank resolveBank(User caller, Long bankId) {
        if (caller.getRole() == Role.ADMIN) {
            if (bankId == null) {
                throw new InvalidRequestException("Administrators must supply a bloodBankId when claiming.");
            }
            return bankRepository.findById(bankId)
                    .orElseThrow(() -> new ResourceNotFoundException("Blood bank not found."));
        }
        if (!caller.getRole().isBloodBank()) {
            throw new ForbiddenAccessException("Only blood bank staff or administrators can claim requests.");
        }
        BloodBank owned = bankRepository.findByUserId(caller.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Blood bank profile not found."));
        if (bankId != null && !owned.getId().equals(bankId)) {
            throw new ForbiddenAccessException("You cannot claim requests for another blood bank.");
        }
        return owned;
    }
}
