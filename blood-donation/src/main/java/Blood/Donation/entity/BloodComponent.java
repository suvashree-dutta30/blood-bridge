package Blood.Donation.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/** Blood components tracked in stock. Labels mirror the React frontend's mock data. */
public enum BloodComponent {
    WHOLE_BLOOD("Whole Blood"),
    PACKED_RED_BLOOD_CELLS("Packed Red Blood Cells (PRBC)"),
    FRESH_FROZEN_PLASMA("Fresh Frozen Plasma (FFP)"),
    PLATELETS("Platelets (RDP/SDP)"),
    CRYOPRECIPITATE("Cryoprecipitate");

    private final String label;

    BloodComponent(String label) {
        this.label = label;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    @JsonCreator
    public static BloodComponent from(String value) {
        if (value == null) {
            throw new IllegalArgumentException("Blood component is required");
        }
        for (BloodComponent component : values()) {
            if (component.label.equalsIgnoreCase(value.trim()) || component.name().equalsIgnoreCase(value.trim())) {
                return component;
            }
        }
        throw new IllegalArgumentException("Unknown blood component: " + value);
    }
}
