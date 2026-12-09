package com.ayutrack.user;

import com.ayutrack.common.ApiResponse;
import com.ayutrack.common.PageResponse;
import com.ayutrack.common.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ApiResponse<PageResponse<UserDtos.UserResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.ASC, "id"));
        return ApiResponse.ok(userService.listUsers(search, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/{id}")
    public ApiResponse<UserDtos.UserResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(userService.getUser(id), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserDtos.UserResponse>> create(
            @Valid @RequestBody UserDtos.CreateUserRequest req,
            HttpServletRequest request
    ) {
        UserDtos.UserResponse created = userService.createUser(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "User created", RequestIdFilter.currentRequestId(request)));
    }

    @PutMapping("/{id}")
    public ApiResponse<UserDtos.UserResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody UserDtos.UpdateUserRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(userService.updateUser(id, req), "User updated", RequestIdFilter.currentRequestId(request));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<UserDtos.UserResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserDtos.UpdateUserStatusRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(userService.updateStatus(id, req), "User status updated", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/{id}/assignments")
    public ApiResponse<UserDtos.UserAssignmentsResponse> getAssignments(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(userService.getAssignments(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/{id}/assignments")
    public ApiResponse<UserDtos.UserAssignmentsResponse> updateAssignments(
            @PathVariable Long id,
            @RequestBody UserDtos.UserAssignmentsRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                userService.updateAssignments(id, req),
                "User trial and site assignments updated",
                RequestIdFilter.currentRequestId(request)
        );
    }
}
