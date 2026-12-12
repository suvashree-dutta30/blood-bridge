package Blood.Donation.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** ABO/Rh blood groups. JSON uses the familiar labels such as "O+". */
public enum BloodGroup {
    A_POSITIVE("A+"),
    A_NEGATIVE("A-"),
    B_POSITIVE("B+"),
    B_NEGATIVE("B-"),
    AB_POSITIVE("AB+"),
    AB_NEGATIVE("AB-"),
    O_POSITIVE("O+"),
    O_NEGATIVE("O-");

    private final String label;

    BloodGroup(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    @JsonCreator
    public static BloodGroup from(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Blood group is required");
        }
        String compact = value.trim().replace(" ", "").replace("pos", "+").replace("neg", "-");
        for (BloodGroup group : values()) {
            if (group.label.equalsIgnoreCase(compact) || group.name().equalsIgnoreCase(compact)) {
                return group;
            }
        }
        throw new IllegalArgumentException("Unknown blood group: " + value);
    }
}
