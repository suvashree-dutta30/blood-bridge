package Blood.Donation.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Check;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Public facility directory entry for hospitals and blood banks imported from
 * external sources (e.g. hospital directory CSV, government portals).
 *
 * This table is independent of bb_users - imported records do not require a
 * linked login account. A directory record may optionally link to an existing
 * bb_hospitals or bb_blood_banks row, but never both simultaneously.
 */
@Entity
@Table(name = "bb_facility_directory")
@Check(name = "ck_facility_directory_not_both_linked",
        constraints = "(linked_hospital_id IS NULL OR linked_blood_bank_id IS NULL)")
@Getter
@Setter
@NoArgsConstructor
public class FacilityDirectory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "facility_type", nullable = false, length = 20)
    private FacilityType facilityType;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 300)
    private String address;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String district;

    @Column(length = 100)
    private String state;

    private Double latitude;

    private Double longitude;

    @Column(name = "contact_phone", length = 40)
    private String contactPhone;

    @Column(name = "contact_email", length = 190)
    private String contactEmail;

    @Column(name = "data_source", nullable = false, length = 50)
    private String dataSource;

    @Column(name = "source_record_id", length = 100)
    private String sourceRecordId;

    @Column(name = "imported_at", nullable = false)
    @CreationTimestamp
    private LocalDateTime importedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 20)
    private VerificationStatus verificationStatus = VerificationStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "linked_hospital_id", nullable = true)
    private Hospital linkedHospital;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "linked_blood_bank_id", nullable = true)
    private BloodBank linkedBloodBank;
}
