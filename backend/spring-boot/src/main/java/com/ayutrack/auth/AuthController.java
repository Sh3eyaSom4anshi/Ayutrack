package com.ayutrack.auth;

import com.ayutrack.common.ApiResponse;
import com.ayutrack.common.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthDtos.AuthResponse>> register(
            @Valid @RequestBody AuthDtos.RegisterRequest req,
            HttpServletRequest request
    ) {
        AuthDtos.AuthResponse response = authService.register(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Registration successful", RequestIdFilter.currentRequestId(request)));
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.AuthResponse> login(
            @Valid @RequestBody AuthDtos.LoginRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(authService.login(req), "Login successful", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/demo-config")
    public ApiResponse<AuthDtos.DemoConfigResponse> demoConfig(HttpServletRequest request) {
        return ApiResponse.ok(authService.demoConfig(), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/demo-login")
    public ApiResponse<AuthDtos.AuthResponse> demoLogin(
            @Valid @RequestBody AuthDtos.DemoLoginRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(authService.demoLogin(req), "Demo login successful", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthDtos.AuthResponse> refresh(
            @Valid @RequestBody AuthDtos.RefreshTokenRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(authService.refresh(req), "Token refreshed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @RequestBody(required = false) AuthDtos.LogoutRequest req,
            HttpServletRequest request
    ) {
        authService.logout(req);
        return ApiResponse.ok(null, "Logged out", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserProfileResponse> me(HttpServletRequest request) {
        return ApiResponse.ok(authService.currentProfile(), RequestIdFilter.currentRequestId(request));
    }
}
