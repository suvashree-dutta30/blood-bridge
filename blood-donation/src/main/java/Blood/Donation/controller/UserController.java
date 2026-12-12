package Blood.Donation.controller;

import Blood.Donation.dto.AuthDtos.UpdateAccountStatusRequest;
import Blood.Donation.dto.AuthDtos.UserDto;
import Blood.Donation.entity.Role;
import Blood.Donation.service.UserService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public Page<UserDto> list(@PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC)
                              Pageable pageable) {
        return userService.list(pageable);
    }

    @GetMapping("/role/{role}")
    public Page<UserDto> byRole(@PathVariable Role role,
                                @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return userService.byRole(role, pageable);
    }

    @GetMapping("/{id}")
    public UserDto get(@PathVariable Long id) {
        return userService.get(id);
    }

    @PatchMapping("/{id}/status")
    public UserDto updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateAccountStatusRequest request) {
        return userService.updateStatus(id, request);
    }
}
