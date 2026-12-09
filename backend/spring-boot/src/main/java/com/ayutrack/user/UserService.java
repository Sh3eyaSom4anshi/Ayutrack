package com.ayutrack.user;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialRepository;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.researchsite.ResearchSite;
import com.ayutrack.researchsite.ResearchSiteRepository;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserAccessScopeRepository scopeRepository;
    private final ClinicalTrialRepository trialRepository;
    private final ResearchSiteRepository siteRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserAccessScopeRepository scopeRepository,
            ClinicalTrialRepository trialRepository,
            ResearchSiteRepository siteRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.scopeRepository = scopeRepository;
        this.trialRepository = trialRepository;
        this.siteRepository = siteRepository;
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

    @Transactional(readOnly = true)
    public UserDtos.UserAssignmentsResponse getAssignments(Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User not found with id: " + userId);
        }
        List<UserAccessScope> scopes = scopeRepository.findByUserIdWithRefs(userId);
        List<Long> trialIds = scopes.stream()
                .map(UserAccessScope::getTrial)
                .filter(t -> t != null)
                .map(ClinicalTrial::getId)
                .distinct()
                .toList();
        List<Long> siteIds = scopes.stream()
                .map(UserAccessScope::getSite)
                .filter(s -> s != null)
                .map(ResearchSite::getId)
                .distinct()
                .toList();
        return new UserDtos.UserAssignmentsResponse(userId, trialIds, siteIds);
    }

    @Transactional
    public UserDtos.UserAssignmentsResponse updateAssignments(Long userId, UserDtos.UserAssignmentsRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
        scopeRepository.deleteByUserId(userId);

        Set<Long> uniqueTrials = req.trialIds() != null ? new LinkedHashSet<>(req.trialIds()) : Set.of();
        Set<Long> uniqueSites = req.siteIds() != null ? new LinkedHashSet<>(req.siteIds()) : Set.of();

        for (Long trialId : uniqueTrials) {
            ClinicalTrial trial = trialRepository.findByIdAndDeletedFalse(trialId)
                    .orElseThrow(() -> new ResourceNotFoundException("Clinical trial not found with id: " + trialId));
            UserAccessScope scope = new UserAccessScope();
            scope.setUser(user);
            scope.setTrial(trial);
            scopeRepository.save(scope);
        }
        for (Long siteId : uniqueSites) {
            ResearchSite site = siteRepository.findById(siteId)
                    .orElseThrow(() -> new ResourceNotFoundException("Research site not found with id: " + siteId));
            UserAccessScope scope = new UserAccessScope();
            scope.setUser(user);
            scope.setSite(site);
            scopeRepository.save(scope);
        }

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "USER_SCOPE_UPDATED",
                "User",
                String.valueOf(userId),
                "SUCCESS",
                Map.of("trialIds", uniqueTrials.toString(), "siteIds", uniqueSites.toString())
        );
        return new UserDtos.UserAssignmentsResponse(userId, List.copyOf(uniqueTrials), List.copyOf(uniqueSites));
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
