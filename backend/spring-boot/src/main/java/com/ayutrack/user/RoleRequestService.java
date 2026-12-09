package com.ayutrack.user;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class RoleRequestService {

    private final UserRoleRequestRepository roleRequestRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AuditLogService auditLogService;

    public RoleRequestService(
            UserRoleRequestRepository roleRequestRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            AuditLogService auditLogService
    ) {
        this.roleRequestRepository = roleRequestRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public RoleRequestDtos.RoleRequestListResponse listAll(
            RoleRequestStatus status,
            RoleName requestedRole,
            String search
    ) {
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        List<RoleRequestDtos.RoleRequestResponse> items = roleRequestRepository
                .searchRequests(status, requestedRole, normalizedSearch)
                .stream()
                .map(RoleRequestDtos.RoleRequestResponse::from)
                .toList();

        return new RoleRequestDtos.RoleRequestListResponse(items, getSummary());
    }

    @Transactional(readOnly = true)
    public RoleRequestDtos.RoleRequestSummary getSummary() {
        long pending = roleRequestRepository.countByStatus(RoleRequestStatus.PENDING);
        long approved = roleRequestRepository.countByStatus(RoleRequestStatus.APPROVED);
        long rejected = roleRequestRepository.countByStatus(RoleRequestStatus.REJECTED);
        return new RoleRequestDtos.RoleRequestSummary(pending, approved, rejected, pending + approved + rejected);
    }

    @Transactional(readOnly = true)
    public List<RoleRequestDtos.RoleRequestResponse> listMyRequests() {
        Long userId = SecurityUtils.currentUserId();
        if (userId == null) {
            throw new BadRequestException("No authenticated user");
        }
        return roleRequestRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(RoleRequestDtos.RoleRequestResponse::from)
                .toList();
    }

    @Transactional
    public RoleRequestDtos.RoleRequestResponse submitMyRequest(RoleRequestDtos.CreateRoleRequest req) {
        Long userId = SecurityUtils.currentUserId();
        if (userId == null) {
            throw new BadRequestException("No authenticated user");
        }
        if (!req.requestedRole().isProfessionalRequestable()) {
            throw new BadRequestException("Only professional roles can be requested for approval");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean alreadyHasRole = user.getRoles().stream()
                .anyMatch(r -> r.getName() == req.requestedRole());
        if (alreadyHasRole) {
            throw new ConflictException("You already hold the " + req.requestedRole().name() + " role");
        }
        if (roleRequestRepository.existsByUserIdAndRequestedRoleAndStatus(
                userId, req.requestedRole(), RoleRequestStatus.PENDING)) {
            throw new ConflictException("A pending request for " + req.requestedRole().name() + " already exists");
        }

        UserRoleRequest entity = new UserRoleRequest();
        entity.setUser(user);
        entity.setRequestedRole(req.requestedRole());
        entity.setStatus(RoleRequestStatus.PENDING);
        UserRoleRequest saved = roleRequestRepository.save(entity);

        auditLogService.record(
                user.getId(),
                user.getUsername(),
                "ROLE_REQUEST_SUBMITTED",
                "UserRoleRequest",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("requestedRole", req.requestedRole().name())
        );

        return RoleRequestDtos.RoleRequestResponse.from(saved);
    }

    @Transactional
    public RoleRequestDtos.RoleRequestResponse approve(Long requestId, RoleRequestDtos.ReviewRoleRequest body) {
        UserRoleRequest roleRequest = roleRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Role request not found with id: " + requestId));

        if (roleRequest.getStatus() != RoleRequestStatus.PENDING) {
            throw new ConflictException("Role request has already been " + roleRequest.getStatus().name().toLowerCase());
        }

        User reviewer = resolveReviewer();
        User targetUser = roleRequest.getUser();
        Role targetRole = roleRepository.findByName(roleRequest.getRequestedRole())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleRequest.getRequestedRole()));

        // Replace default VIEWER role with the approved professional role while preserving any other elevated roles
        Set<Role> updatedRoles = new HashSet<>(targetUser.getRoles());
        updatedRoles.removeIf(r -> r.getName() == RoleName.VIEWER);
        updatedRoles.add(targetRole);
        targetUser.setRoles(updatedRoles);
        userRepository.save(targetUser);

        String comments = normalizeComments(body);
        roleRequest.setStatus(RoleRequestStatus.APPROVED);
        roleRequest.setReviewedBy(reviewer);
        roleRequest.setReviewedAt(Instant.now());
        roleRequest.setReviewComments(comments);
        UserRoleRequest saved = roleRequestRepository.save(roleRequest);

        Map<String, Object> auditMeta = new HashMap<>();
        auditMeta.put("targetUserId", targetUser.getId());
        auditMeta.put("targetUsername", targetUser.getUsername());
        auditMeta.put("approvedRole", roleRequest.getRequestedRole().name());
        if (comments != null) {
            auditMeta.put("reviewComments", comments);
        }

        auditLogService.record(
                reviewer.getId(),
                reviewer.getUsername(),
                "ROLE_REQUEST_APPROVED",
                "UserRoleRequest",
                String.valueOf(saved.getId()),
                "SUCCESS",
                auditMeta
        );

        return RoleRequestDtos.RoleRequestResponse.from(saved);
    }

    @Transactional
    public RoleRequestDtos.RoleRequestResponse reject(Long requestId, RoleRequestDtos.ReviewRoleRequest body) {
        UserRoleRequest roleRequest = roleRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Role request not found with id: " + requestId));

        if (roleRequest.getStatus() != RoleRequestStatus.PENDING) {
            throw new ConflictException("Role request has already been " + roleRequest.getStatus().name().toLowerCase());
        }

        User reviewer = resolveReviewer();
        User targetUser = roleRequest.getUser();
        String comments = normalizeComments(body);

        roleRequest.setStatus(RoleRequestStatus.REJECTED);
        roleRequest.setReviewedBy(reviewer);
        roleRequest.setReviewedAt(Instant.now());
        roleRequest.setReviewComments(comments);
        UserRoleRequest saved = roleRequestRepository.save(roleRequest);

        Map<String, Object> auditMeta = new HashMap<>();
        auditMeta.put("targetUserId", targetUser.getId());
        auditMeta.put("targetUsername", targetUser.getUsername());
        auditMeta.put("rejectedRole", roleRequest.getRequestedRole().name());
        if (comments != null) {
            auditMeta.put("reviewComments", comments);
        }

        auditLogService.record(
                reviewer.getId(),
                reviewer.getUsername(),
                "ROLE_REQUEST_REJECTED",
                "UserRoleRequest",
                String.valueOf(saved.getId()),
                "SUCCESS",
                auditMeta
        );

        return RoleRequestDtos.RoleRequestResponse.from(saved);
    }

    private User resolveReviewer() {
        Long reviewerId = SecurityUtils.currentUserId();
        if (reviewerId == null) {
            throw new BadRequestException("No authenticated administrator");
        }
        return userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer user not found"));
    }

    private String normalizeComments(RoleRequestDtos.ReviewRoleRequest body) {
        if (body == null || body.reviewComments() == null || body.reviewComments().isBlank()) {
            return null;
        }
        return body.reviewComments().trim();
    }
}
