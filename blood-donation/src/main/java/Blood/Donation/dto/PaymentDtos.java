package Blood.Donation.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** DEMONSTRATION ONLY: no real gateway and no card details are accepted. */
public final class PaymentDtos {
    private PaymentDtos() {}

    public record DemoPaymentRequest(Long relatedRequestId, Long bloodBankId,
                                     @DecimalMin(value = "0.01") BigDecimal amount,
                                     @Size(max = 120) String methodLabel,
                                     @Size(max = 80) String transactionRef) {}

    public record DemoPaymentDto(Long id, Long relatedRequestId, Long bloodBankId, BigDecimal amount,
                                 String methodLabel, String status, String transactionRef, String note,
                                 LocalDateTime createdAt) {}
}
