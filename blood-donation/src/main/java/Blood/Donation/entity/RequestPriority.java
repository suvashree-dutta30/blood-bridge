package Blood.Donation.entity;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Priority levels used by the DSA priority queue.
 * Lower rank == processed earlier. CRITICAL_EMERGENCY is the highest.
 */
public enum RequestPriority {
    CRITICAL_EMERGENCY("critical emergency", 0),
    URGENT("urgent", 1),
    PLANNED_OPERATION("planned operation", 2),
    SCHEDULED_REQUIREMENT("scheduled requirement", 3);

    private final String label;
    private final int rank;

    RequestPriority(String label, int rank) {
        this.label = label;
        this.rank = rank;
    }

    @JsonValue
    public String getLabel() {
        return label;
    }

    public int getRank() {
        return rank;
    }

    @JsonCreator
    public static RequestPriority from(String value) {
        if (value == null || value.isBlank()) {
            return SCHEDULED_REQUIREMENT;
        }
        String compact = value.trim().toLowerCase().replace('_', ' ').replace('-', ' ');
        for (RequestPriority priority : values()) {
            if (priority.label.equals(compact) || priority.name().equalsIgnoreCase(value.trim().replace(' ', '_'))) {
                return priority;
            }
        }
        // Common shorthand used by the existing UI.
        return switch (compact) {
            case "emergency", "critical", "high" -> CRITICAL_EMERGENCY;
            case "medium" -> URGENT;
            case "low", "routine" -> SCHEDULED_REQUIREMENT;
            default -> throw new IllegalArgumentException("Unknown priority: " + value);
        };
    }
}
