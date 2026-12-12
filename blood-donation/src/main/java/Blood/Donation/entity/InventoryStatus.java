package Blood.Donation.entity;

/** Current state of a recorded stock batch. "AVAILABLE" does NOT mean clinically approved. */
public enum InventoryStatus {
    AVAILABLE,
    RESERVED,
    EXPIRED,
    ISSUED,
    DEPLETED
}
