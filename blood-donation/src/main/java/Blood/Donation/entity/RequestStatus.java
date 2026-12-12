package Blood.Donation.entity;

/** Status of a blood request. Every transition is recorded and validated by the service layer. */
public enum RequestStatus {
    PENDING,
    UNDER_REVIEW,
    APPROVED,
    REJECTED,
    FULFILLED,
    CANCELLED
}
