package com.ayutrack.user;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public class RoleRequestDtos {

    public record CreateRoleRequest(
            @NotNull RoleName requestedRole
    ) {}

    public record ReviewRoleRequest(
            @Size(max = 500) String reviewComments
    ) {}

    public record RoleRequestSummary(
            long pendingCount,
            long approvedCount,
            long rejectedCount,
            long totalCount
    ) {}

    public record RoleRequestListResponse(
            List<RoleRequestResponse> items,
            RoleRequestSummary summary
    ) {}

    public record RoleRequestResponse(
            Long id,
            Long userId,
            String username,
            String fullName,
            String email,
            Set<RoleName> currentRoles,
            RoleName requestedRole,
            RoleRequestStatus status,
            Long reviewedByUserId,
            String reviewedByUsername,
            String reviewedByFullName,
            Instant reviewedAt,
            String reviewComments,
            Instant createdAt
    ) {
        public static RoleRequestResponse from(UserRoleRequest req) {
            User user = req.getUser();
            User reviewer = req.getReviewedBy();
            return new RoleRequestResponse(
                    req.getId(),
                    user.getId(),
                    user.getUsername(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getRoles().stream().map(Role::getName).collect(Collectors.toSet()),
                    req.getRequestedRole(),
                    req.getStatus(),
                    reviewer != null ? reviewer.getId() : null,
                    reviewer != null ? reviewer.getUsername() : null,
                    reviewer != null ? reviewer.getFullName() : null,
                    req.getReviewedAt(),
                    req.getReviewComments(),
                    req.getCreatedAt()
            );
        }
    }
}
