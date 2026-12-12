package Blood.Donation.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DEMONSTRATION ONLY. No real payment gateway, no card data, no money moves.
 * Kept because the React app shows a sandbox payments panel.
 */
@Entity
@Table(name = "bb_demo_payments")
@Getter
@Setter
@NoArgsConstructor
public class DemoPayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "related_request_id")
    private Long relatedRequestId;

    @Column(name = "blood_bank_id")
    private Long bloodBankId;

    @Column(name = "created_by_user_id")
    private Long createdByUserId;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(name = "method_label", length = 120)
    private String methodLabel;

    @Column(nullable = false, length = 30)
    private String status = "SANDBOX_ONLY";

    @Column(name = "transaction_ref", length = 80)
    private String transactionRef;

    @Column(length = 500)
    private String note = "DEMO ONLY - no real payment was processed and no card details were collected.";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
