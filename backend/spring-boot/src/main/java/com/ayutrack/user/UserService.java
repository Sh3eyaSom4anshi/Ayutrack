package com.ayutrack.user;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserDtos.UserResponse> listUsers(String search, Pageable pageable) {
        Page<User> page;
        if (search != null && !search.isBlank()) {
            String q = search.trim();
            page = userRepository.findByUsernameContainingIgnoreCaseOrFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                    q, q, q, pageable
            );
        } else {
            page = userRepository.findAll(pageable);
        }
        return PageResponse.from(page.map(UserDtos.UserResponse::from));
    }

    @Transactional(readOnly = true)
    public UserDtos.UserResponse getUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return UserDtos.UserResponse.from(user);
    }

    @Transactional
    public UserDtos.UserResponse createUser(UserDtos.CreateUserRequest req) {
        if (userRepository.existsByUsername(req.username())) {
            throw new ConflictException("Username already exists: " + req.username());
        }
        if (userRepository.existsByEmail(req.email())) {
            throw new ConflictException("Email already exists: " + req.email());
        }
        User user = new User();
        user.setUsername(req.username().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setStatus(UserStatus.ACTIVE);
        user.setEnabled(true);
        user.setRoles(resolveRoles(req.roles()));
        User saved = userRepository.save(user);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "USER_CREATED",
                "User",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("createdUsername", saved.getUsername(), "roles", req.roles().toString())
        );
        return UserDtos.UserResponse.from(saved);
    }

    @Transactional
    public UserDtos.UserResponse updateUser(Long id, UserDtos.UpdateUserRequest req) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        String normalizedEmail = req.email().trim().toLowerCase();
        userRepository.findByEmail(normalizedEmail).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new ConflictException("Email already in use: " + normalizedEmail);
            }
        });
        user.setEmail(normalizedEmail);
        user.setFullName(req.fullName().trim());
        user.setRoles(resolveRoles(req.roles()));
        User saved = userRepository.save(user);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "USER_UPDATED_ROLES",
                "User",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("roles", req.roles().toString())
        );
        return UserDtos.UserResponse.from(saved);
    }

    @Transactional
    public UserDtos.UserResponse updateStatus(Long id, UserDtos.UpdateUserStatusRequest req) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        user.setStatus(req.status());
        user.setEnabled(req.enabled());
        User saved = userRepository.save(user);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "USER_STATUS_CHANGED",
                "User",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("status", req.status().name(), "enabled", req.enabled())
        );
        return UserDtos.UserResponse.from(saved);
    }

    public Set<Role> resolveRoles(Set<RoleName> roleNames) {
        Set<Role> roles = new HashSet<>();
        for (RoleName name : roleNames) {
            Role role = roleRepository.findByName(name)
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + name));
            roles.add(role);
        }
        return roles;
    }
}
