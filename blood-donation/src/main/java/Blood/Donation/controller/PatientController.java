package Blood.Donation.controller;

import Blood.Donation.dto.PatientDtos.PatientDto;
import Blood.Donation.dto.PatientDtos.PatientUpdateRequest;
import Blood.Donation.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping("/me")
    public PatientDto myProfile() {
        return patientService.myProfile();
    }

    @PatchMapping("/me")
    public PatientDto updateMyProfile(@Valid @RequestBody PatientUpdateRequest request) {
        return patientService.updateMyProfile(request);
    }

    @GetMapping("/blood-groups")
    public List<String> bloodGroups() {
        return patientService.bloodGroups();
    }

    @GetMapping
    public Page<PatientDto> list(@PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return patientService.list(pageable);
    }

    @GetMapping("/{id}")
    public PatientDto get(@PathVariable Long id) {
        return patientService.get(id);
    }
}
