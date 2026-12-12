package Blood.Donation.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * The kinds of account BloodBridge supports.
 * ADMIN is a network/system role used for verification and account administration;
 * the four domain roles are PATIENT, HOSPITAL, GOVERNMENT_BLOOD_BANK and PRIVATE_BLOOD_BANK.
 */
public enum Role {
    PATIENT("patient"),
    HOSPITAL("hospital"),
    GOVERNMENT_BLOOD_BANK("government_blood_bank"),
    PRIVATE_BLOOD_BANK("private_blood_bank"),
    ADMIN("admin");

    private final String label;

    Role(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    /** Accepts both the enum name and the friendly label from JSON. */
    @JsonCreator
    public static Role from(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Role is required");
        }
        String normalised = value.trim().toUpperCase().replace('-', '_').replace(' ', '_');
        for (Role role : values()) {
            if (role.name().equals(normalised) || role.label.equalsIgnoreCase(value.trim())) {
                return role;
            }
        }
        // Helpful aliases used by the existing React frontend.
        return switch (normalised) {
            case "BLOODBANK", "BLOOD_BANK" -> goVernmentOrPrivate(value);
            case "GOVERNMENT", "GOV_BANK" -> GOVERNMENT_BLOOD_BANK;
            case "PRIVATE" -> PRIVATE_BLOOD_BANK;
            default -> throw new IllegalArgumentException("Unknown role: " + value);
        };
    }

    private static Role goVernmentOrPrivate(String value) {
        String lower = value.toLowerCase();
        if (lower.contains("private")) {
            return PRIVATE_BLOOD_BANK;
        }
        return GOVERNMENT_BLOOD_BANK;
    }

    public String getAuthority() {
        return "ROLE_" + name();
    }

    public boolean isBloodBank() {
        return this == GOVERNMENT_BLOOD_BANK || this == PRIVATE_BLOOD_BANK;
    }
}
