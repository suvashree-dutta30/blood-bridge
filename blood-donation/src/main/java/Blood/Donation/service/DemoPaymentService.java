package Blood.Donation.service;

import Blood.Donation.dto.PaymentDtos.DemoPaymentDto;
import Blood.Donation.dto.PaymentDtos.DemoPaymentRequest;
import Blood.Donation.entity.DemoPayment;
import Blood.Donation.exception.InvalidRequestException;
import Blood.Donation.repository.DemoPaymentRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * DEMONSTRATION ONLY. Stores a sandbox marker, never card details and never
 * contacts a payment gateway. The React panel shows the same sandbox idea.
 */
@Service
public class DemoPaymentService {

    private final DemoPaymentRepository repository;
    private final CurrentUser currentUser;

    public DemoPaymentService(DemoPaymentRepository repository, CurrentUser currentUser) {
        this.repository = repository;
        this.currentUser = currentUser;
    }

    @Transactional
    public DemoPaymentDto record(DemoPaymentRequest request) {
        if (request.amount() == null || request.amount().signum() <= 0) {
            throw new InvalidRequestException("Demo amount must be greater than zero.");
        }
        DemoPayment payment = new DemoPayment();
        payment.setRelatedRequestId(request.relatedRequestId());
        payment.setBloodBankId(request.bloodBankId());
        payment.setCreatedByUserId(currentUser.require().getId());
        payment.setAmount(request.amount());
        payment.setMethodLabel(request.methodLabel() == null ? "Sandbox (demo)" : request.methodLabel());
        payment.setTransactionRef(request.transactionRef() == null
                ? "DEMO-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()
                : request.transactionRef());
        return toDto(repository.save(payment));
    }

    @Transactional(readOnly = true)
    public Page<DemoPaymentDto> mine(Pageable pageable) {
        return repository.findByCreatedByUserId(currentUser.require().getId(), pageable).map(this::toDto);
    }

    private DemoPaymentDto toDto(DemoPayment p) {
        return new DemoPaymentDto(p.getId(), p.getRelatedRequestId(), p.getBloodBankId(), p.getAmount(),
                p.getMethodLabel(), p.getStatus(), p.getTransactionRef(), p.getNote(), p.getCreatedAt());
    }
}
