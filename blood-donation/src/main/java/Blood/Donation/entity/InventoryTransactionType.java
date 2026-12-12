package Blood.Donation.entity;

/** Audit trail entry describing why an inventory quantity changed. */
public enum InventoryTransactionType {
    STOCK_ADDED,
    DONATION_RECORDED,
    STOCK_ADJUSTED,
    RESERVED,
    RELEASED,
    ISSUED,
    MARKED_EXPIRED
}
