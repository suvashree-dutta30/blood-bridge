package Blood.Donation.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/** Permanent request record in MySQL. The DSA queue is derived from these rows. */
@Entity
@Table(name = "bb_blood_requests")
@Getter
@Setter
@NoArgsConstructor
public class BloodRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "requester_id", nullable = false)
    private User requester;

    @Enumerated(EnumType.STRING)
    @Column(name = "requester_type", nullable = false, length = 40)
    private Role requesterType;

    @Column(name = "patient_name", length = 200)
    private String patientName;

    @Enumerated(EnumType.STRING)
    @Column(name = "blood_group", nullable = false, length = 20)
    private BloodGroup bloodGroup;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private BloodComponent component;

    @Column(name = "required_units", nullable = false)
    private int requiredUnits;

    @Column(name = "reserved_units", nullable = false)
    private int reservedUnits = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RequestPriority priority;

    @Column(name = "required_at")
    private LocalDateTime requiredAt;

    @CreationTimestamp
    @Column(name = "request_date", updatable = false)
    private LocalDateTime requestDate;

    @Column(length = 200)
    private String location;

    private Double latitude;
    private Double longitude;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RequestStatus status = RequestStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_blood_bank_id")
    private BloodBank assignedBloodBank;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    @Column(name = "fulfilled_at")
    private LocalDateTime fulfilledAt;

    /** Guard against duplicate processing: set once a staff member claims the request. */
    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @Column(name = "processed_by", length = 190)
    private String processedBy;

    @Column(length = 1000)
    private String notes;

    @Version
    private Long version;
}
