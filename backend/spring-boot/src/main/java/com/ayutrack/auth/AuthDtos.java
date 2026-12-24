package com.ayutrack.auth;

import com.ayutrack.user.RoleName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 100) String username,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank @Size(max = 150) String fullName
    ) {}

    public record LoginRequest(
            @NotBlank String username,
            @NotBlank String password
    ) {}

    public record DemoLoginRequest(
            @NotBlank String role
    ) {}

    public record DemoProfileResponse(
            RoleName role,
            String initials,
            String title,
            String fullName,
            String username,
            String email,
            String description
    ) {}

    public record DemoConfigResponse(
            boolean demoLoginEnabled,
            java.util.List<DemoProfileResponse> profiles
    ) {}

    public record RefreshTokenRequest(
            @NotBlank String refreshToken
    ) {}

    public record LogoutRequest(
            String refreshToken
    ) {}

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresInSeconds,
            UserProfileResponse user
    ) {}

    public record UserProfileResponse(
            Long id,
            String username,
            String email,
            String fullName,
            Set<RoleName> roles,
            Instant lastLoginAt
    ) {}
}
