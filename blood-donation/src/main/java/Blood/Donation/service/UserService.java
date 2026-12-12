package Blood.Donation.service;

import Blood.Donation.dto.AuthDtos.UpdateAccountStatusRequest;
import Blood.Donation.dto.AuthDtos.UserDto;
import Blood.Donation.entity.AccountStatus;
import Blood.Donation.entity.Role;
import Blood.Donation.entity.User;
import Blood.Donation.exception.ResourceNotFoundException;
import Blood.Donation.repository.UserRepository;
import Blood.Donation.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final CurrentUser currentUser;

    public UserService(UserRepository userRepository, CurrentUser currentUser) {
        this.userRepository = userRepository;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public Page<UserDto> list(Pageable pageable) {
        currentUser.requireAdmin();
        return userRepository.findAll(pageable).map(AuthService::toDto);
    }

    @Transactional(readOnly = true)
    public Page<UserDto> byRole(Role role, Pageable pageable) {
        currentUser.requireAdmin();
        return userRepository.findByRole(role, pageable).map(AuthService::toDto);
    }

    @Transactional(readOnly = true)
    public UserDto get(Long id) {
        currentUser.requireSelfOrAdmin(id);
        return AuthService.toDto(find(id));
    }

    @Transactional
    public UserDto updateStatus(Long id, UpdateAccountStatusRequest request) {
        currentUser.requireAdmin();
        User caller = currentUser.require();
        if (caller.getId().equals(id) && request.status() != AccountStatus.ACTIVE) {
            throw new IllegalArgumentException("You cannot deactivate your own account.");
        }
        User target = find(id);
        if (target.getRole() == Role.HOSPITAL || target.getRole().isBloodBank()) {
            throw new Blood.Donation.exception.ForbiddenAccessException(
                    "Institutional accounts are reviewed via /api/admin/registrations so account and institution status stay in sync.");
        }
        target.setAccountStatus(request.status());
        return AuthService.toDto(userRepository.save(target));
    }

    private User find(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }
}
