package com.ayutrack.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public class UserDtos {

    public record CreateUserRequest(
            @NotBlank @Size(min = 3, max = 100) String username,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank @Size(max = 150) String fullName,
            @NotEmpty Set<RoleName> roles
    ) {}

    public record UpdateUserRequest(
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(max = 150) String fullName,
            @NotEmpty Set<RoleName> roles
    ) {}

    public record UpdateUserStatusRequest(
            @NotNull UserStatus status,
            @NotNull Boolean enabled
    ) {}

    public record UserAssignmentsRequest(
            List<Long> trialIds,
            List<Long> siteIds
    ) {}

    public record UserAssignmentsResponse(
            Long userId,
            List<Long> trialIds,
            List<Long> siteIds
    ) {}

    public record UserResponse(
            Long id,
            String username,
            String email,
            String fullName,
            UserStatus status,
            boolean enabled,
            Set<RoleName> roles,
            Instant lastLoginAt,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static UserResponse from(User user) {
            return new UserResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getStatus(),
                    user.isEnabled(),
                    user.getRoles().stream().map(Role::getName).collect(Collectors.toSet()),
                    user.getLastLoginAt(),
                    user.getCreatedAt(),
                    user.getUpdatedAt()
            );
        }
    }
}
