package Blood.Donation.controller;

import Blood.Donation.dto.RequestDtos.AssignBankRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestCreateRequest;
import Blood.Donation.dto.RequestDtos.BloodRequestDto;
import Blood.Donation.dto.RequestDtos.ClaimRequest;
import Blood.Donation.dto.RequestDtos.RequestStatusUpdateRequest;
import Blood.Donation.dto.RequestDtos.SuggestionResponse;
import Blood.Donation.entity.BloodComponent;
import Blood.Donation.entity.BloodGroup;
import Blood.Donation.entity.RequestStatus;
import Blood.Donation.service.BloodRequestService;
import Blood.Donation.service.PriorityQueueService;
import Blood.Donation.service.SuggestionService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/blood-requests")
public class BloodRequestController {

    private final BloodRequestService requestService;
    private final PriorityQueueService queueService;
    private final SuggestionService suggestionService;

    public BloodRequestController(BloodRequestService requestService, PriorityQueueService queueService,
                                  SuggestionService suggestionService) {
        this.requestService = requestService;
        this.queueService = queueService;
        this.suggestionService = suggestionService;
    }

    @PostMapping
    public ResponseEntity<BloodRequestDto> create(@Valid @RequestBody BloodRequestCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(requestService.create(request));
    }

    @GetMapping("/queue")
    public List<?> queue() {
        return queueService.queue();
    }

    @PostMapping("/queue/claim")
    public BloodRequestDto claim(@RequestBody(required = false) ClaimRequest request) {
        return queueService.claimNext(request == null ? null : request.bloodBankId());
    }

    @GetMapping("/suggestions")
    public SuggestionResponse suggestions(@RequestParam BloodGroup bloodGroup,
                                          @RequestParam BloodComponent component,
                                          @RequestParam(defaultValue = "1") int requiredUnits,
                                          @RequestParam(required = false) Double latitude,
                                          @RequestParam(required = false) Double longitude,
                                          @RequestParam(required = false) Double maxDistanceKm) {
        return suggestionService.suggest(bloodGroup, component, requiredUnits, latitude, longitude, maxDistanceKm);
    }

    @GetMapping("/me")
    public Page<BloodRequestDto> myRequests(
            @PageableDefault(size = 20, sort = "requestDate", direction = Sort.Direction.DESC) Pageable pageable) {
        return requestService.myRequests(pageable);
    }

    @GetMapping("/history")
    public Page<BloodRequestDto> history(
            @PageableDefault(size = 20, sort = "requestDate", direction = Sort.Direction.DESC) Pageable pageable) {
        return requestService.history(pageable);
    }

    @GetMapping
    public Page<BloodRequestDto> list(@RequestParam(required = false) RequestStatus status,
                                      @PageableDefault(size = 20, sort = "requestDate",
                                              direction = Sort.Direction.DESC) Pageable pageable) {
        return requestService.list(pageable, status);
    }

    @GetMapping("/{id}")
    public BloodRequestDto get(@PathVariable Long id) {
        return requestService.get(id);
    }

    @PatchMapping("/{id}/status")
    public BloodRequestDto updateStatus(@PathVariable Long id,
                                        @Valid @RequestBody RequestStatusUpdateRequest request) {
        return requestService.updateStatus(id, request);
    }

    @PostMapping("/{id}/assign")
    public BloodRequestDto assign(@PathVariable Long id, @Valid @RequestBody AssignBankRequest request) {
        return requestService.assign(id, request);
    }

    @PostMapping("/{id}/approve")
    public BloodRequestDto approve(@PathVariable Long id) {
        return requestService.approve(id);
    }

    @PostMapping("/{id}/reject")
    public BloodRequestDto reject(@PathVariable Long id, @RequestParam(required = false) String reason) {
        return requestService.reject(id, reason);
    }

    @PostMapping("/{id}/cancel")
    public BloodRequestDto cancel(@PathVariable Long id) {
        return requestService.cancel(id);
    }

    @PostMapping("/{id}/fulfill")
    public BloodRequestDto fulfill(@PathVariable Long id) {
        return requestService.fulfill(id);
    }
}
