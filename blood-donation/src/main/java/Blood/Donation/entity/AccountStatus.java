package Blood.Donation.entity;

/** Lifecycle state of a user account. Only ACTIVE accounts may authenticate. */
public enum AccountStatus {
    ACTIVE,
    PENDING_APPROVAL,
    SUSPENDED,
    DISABLED
}
