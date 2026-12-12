package Blood.Donation.controller;

import Blood.Donation.dto.PaymentDtos.DemoPaymentDto;
import Blood.Donation.dto.PaymentDtos.DemoPaymentRequest;
import Blood.Donation.service.DemoPaymentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** DEMONSTRATION ONLY: no real gateway, no card details, no money transferred. */
@RestController
@RequestMapping("/api/demo/payments")
public class DemoPaymentController {

    private final DemoPaymentService service;

    public DemoPaymentController(DemoPaymentService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<DemoPaymentDto> record(@Valid @RequestBody DemoPaymentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.record(request));
    }

    @GetMapping
    public Page<DemoPaymentDto> mine(@PageableDefault(size = 20, sort = "createdAt",
            direction = Sort.Direction.DESC) Pageable pageable) {
        return service.mine(pageable);
    }
}
