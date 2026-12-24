package com.ayutrack.auth;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.config.AppProperties;
import com.ayutrack.config.DemoUserSeeder;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.CustomUserDetails;
import com.ayutrack.security.JwtTokenProvider;
import com.ayutrack.security.SecurityUtils;
import com.ayutrack.user.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final AppProperties appProperties;
    private final AuditLogService auditLogService;
    private final DemoUserSeeder demoUserSeeder;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider,
            AppProperties appProperties,
            AuditLogService auditLogService,
            DemoUserSeeder demoUserSeeder
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.appProperties = appProperties;
        this.auditLogService = auditLogService;
        this.demoUserSeeder = demoUserSeeder;
    }

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest req) {
        String username = req.username().trim();
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByUsername(username)) {
            throw new ConflictException("Username already exists: " + username);
        }
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Email already exists: " + email);
        }
        Role viewerRole = roleRepository.findByName(RoleName.VIEWER)
                .orElseThrow(() -> new ResourceNotFoundException("Default role VIEWER not found"));

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setStatus(UserStatus.ACTIVE);
        user.setEnabled(true);
        user.setRoles(Set.of(viewerRole));
        user.setLastLoginAt(Instant.now());
        User saved = userRepository.save(user);

        auditLogService.record(
                saved.getId(),
                saved.getUsername(),
                "USER_REGISTERED",
                "User",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("assignedRole", RoleName.VIEWER.name())
        );

        return issueTokens(saved);
    }

    @Transactional(readOnly = true)
    public AuthDtos.DemoConfigResponse demoConfig() {
        boolean enabled = appProperties.getSecurity().getDemoLogin().isEnabled();
        if (!enabled) {
            return new AuthDtos.DemoConfigResponse(false, java.util.List.of());
        }
        java.util.List<AuthDtos.DemoProfileResponse> profiles = DemoUserProfileCatalog.PROFILES.stream()
                .map(p -> new AuthDtos.DemoProfileResponse(
                        p.role(),
                        p.initials(),
                        p.title(),
                        p.fullName(),
                        p.username(),
                        p.email(),
                        p.description()
                ))
                .toList();
        return new AuthDtos.DemoConfigResponse(true, profiles);
    }

    @Transactional
    public AuthDtos.AuthResponse demoLogin(AuthDtos.DemoLoginRequest req) {
        if (!appProperties.getSecurity().getDemoLogin().isEnabled()) {
            auditLogService.recordIndependent(
                    null,
                    req.role(),
                    "AUTH_DEMO_LOGIN",
                    "User",
                    req.role(),
                    "FAILURE",
                    Map.of("reason", "Demo login is disabled in this environment")
            );
            throw new AccessDeniedException("Demo login is disabled in this environment");
        }
        RoleName requestedRole;
        try {
            requestedRole = RoleName.valueOf(req.role().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Unknown demo role: " + req.role());
        }
        DemoUserProfileCatalog.DemoProfileSpec spec = DemoUserProfileCatalog.findByRole(requestedRole)
                .orElseThrow(() -> new BadRequestException("Unsupported demo role: " + req.role()));

        User user = demoUserSeeder.ensureAndFetchDemoUser(spec);
        if (!user.isEnabled() || user.getStatus() != UserStatus.ACTIVE) {
            throw new AccessDeniedException("Demo account is inactive");
        }
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        auditLogService.record(
                user.getId(),
                user.getUsername(),
                "AUTH_DEMO_LOGIN",
                "User",
                String.valueOf(user.getId()),
                "SUCCESS",
                Map.of("role", requestedRole.name())
        );
        return issueTokens(user);
    }

    @Transactional
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest req) {
        try {
            Authentication auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(req.username().trim(), req.password())
            );
            CustomUserDetails principal = (CustomUserDetails) auth.getPrincipal();
            User user = userRepository.findById(principal.getUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            user.setLastLoginAt(Instant.now());
            userRepository.save(user);

            auditLogService.record(
                    user.getId(),
                    user.getUsername(),
                    "AUTH_LOGIN",
                    "User",
                    String.valueOf(user.getId()),
                    "SUCCESS",
                    Map.of()
            );
            return issueTokens(user);
        } catch (BadCredentialsException ex) {
            auditLogService.recordIndependent(
                    null,
                    req.username().trim(),
                    "AUTH_LOGIN",
                    "User",
                    req.username().trim(),
                    "FAILURE",
                    Map.of("reason", "Invalid credentials")
            );
            throw ex;
        }
    }

    @Transactional
    public AuthDtos.AuthResponse refresh(AuthDtos.RefreshTokenRequest req) {
        String hash = sha256(req.refreshToken().trim());
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BadRequestException("Invalid refresh token"));
        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Refresh token expired or revoked");
        }
        User user = existing.getUser();
        if (!user.isEnabled() || user.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("User account is inactive");
        }
        existing.setRevoked(true);
        refreshTokenRepository.save(existing);
        return issueTokens(user);
    }

    @Transactional
    public void logout(AuthDtos.LogoutRequest req) {
        Long userId = SecurityUtils.currentUserId();
        String username = SecurityUtils.currentUsername();
        if (req != null && req.refreshToken() != null && !req.refreshToken().isBlank()) {
            refreshTokenRepository.findByTokenHash(sha256(req.refreshToken().trim()))
                    .ifPresent(token -> {
                        token.setRevoked(true);
                        refreshTokenRepository.save(token);
                    });
        } else if (userId != null) {
            refreshTokenRepository.findByUserIdAndRevokedFalse(userId)
                    .forEach(token -> {
                        token.setRevoked(true);
                        refreshTokenRepository.save(token);
                    });
        }
        auditLogService.record(
                userId,
                username,
                "AUTH_LOGOUT",
                "User",
                userId != null ? String.valueOf(userId) : null,
                "SUCCESS",
                Map.of()
        );
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserProfileResponse currentProfile() {
        Long userId = SecurityUtils.currentUserId();
        if (userId == null) {
            throw new BadRequestException("No authenticated user");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toProfile(user);
    }

    private AuthDtos.AuthResponse issueTokens(User user) {
        CustomUserDetails details = new CustomUserDetails(user);
        String accessToken = jwtTokenProvider.generateAccessToken(details);
        String rawRefreshToken = UUID.randomUUID() + "." + UUID.randomUUID();

        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setUser(user);
        refreshEntity.setTokenHash(sha256(rawRefreshToken));
        refreshEntity.setExpiresAt(Instant.now().plusMillis(appProperties.getSecurity().getJwt().getRefreshExpirationMs()));
        refreshTokenRepository.save(refreshEntity);

        return new AuthDtos.AuthResponse(
                accessToken,
                rawRefreshToken,
                "Bearer",
                jwtTokenProvider.getExpirationSeconds(),
                toProfile(user)
        );
    }

    private AuthDtos.UserProfileResponse toProfile(User user) {
        return new AuthDtos.UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRoles().stream().map(Role::getName).collect(Collectors.toSet()),
                user.getLastLoginAt()
        );
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
