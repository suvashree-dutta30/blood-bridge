package Blood.Donation.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** Separates government and private blood banks. Used by the inventory ownership rule. */
public enum OwnershipType {
    GOVERNMENT("government"),
    PRIVATE("private");

    private final String label;

    OwnershipType(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    @JsonCreator
    public static OwnershipType from(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Ownership type is required");
        }
        for (OwnershipType type : values()) {
            if (type.label.equalsIgnoreCase(value.trim()) || type.name().equalsIgnoreCase(value.trim())) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown ownership type: " + value);
    }
}
