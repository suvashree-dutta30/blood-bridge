package Blood.Donation.dto;

import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.OwnershipType;
import Blood.Donation.entity.RequestPriority;
import Blood.Donation.entity.RequestStatus;
import Blood.Donation.entity.Role;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class RequestDtos {
    private RequestDtos() {}

    public record BloodRequestDto(Long id, Long requesterId, Role requesterType, String patientName,
                                  BloodGroup bloodGroup, BloodComponent component, int requiredUnits,
                                  int reservedUnits, RequestPriority priority, LocalDateTime requiredAt,
                                  LocalDateTime requestDate, String location, Double latitude, Double longitude,
                                  RequestStatus status, Long assignedBloodBankId, String assignedBloodBankName,
                                  String rejectionReason, LocalDateTime approvedAt, LocalDateTime fulfilledAt,
                                  String notes) {}

    public record BloodRequestCreateRequest(@NotNull BloodGroup bloodGroup, @NotNull BloodComponent component,
                                            @Min(1) int requiredUnits, RequestPriority priority,
                                            LocalDateTime requiredAt, @Size(max = 200) String location,
                                            Double latitude, Double longitude,
                                            @Size(max = 200) String patientName,
                                            @Size(max = 1000) String notes) {}

    public record RequestStatusUpdateRequest(@NotNull RequestStatus status, @Size(max = 500) String reason) {}

    public record AssignBankRequest(@NotNull Long bloodBankId) {}

    /** bankId is optional when the caller is a blood-bank account. */
    public record ClaimRequest(Long bloodBankId) {}

    /** One item in the prioritised work list derived from MySQL on every call. */
    public record QueueItemDto(Long requestId, BloodGroup bloodGroup, BloodComponent component,
                               int requiredUnits, RequestPriority priority, RequestStatus status,
                               LocalDateTime requestDate, String location, int queuePosition,
                               boolean requiresStaffReview) {}

    /** A suggestion only - it never reserves, allocates or releases blood. */
    public record BankSuggestionDto(Long bankId, String bankName, OwnershipType ownershipType, String city,
                                    String address, Double distanceKm, int matchingUnits,
                                    String contactPhone, boolean requiresStaffConfirmation) {}

    public record SuggestionResponse(String bloodGroup, String component, int requiredUnits,
                                     java.util.List<BankSuggestionDto> suggestions, String note,
                                     boolean staffConfirmationRequired) {}
}
