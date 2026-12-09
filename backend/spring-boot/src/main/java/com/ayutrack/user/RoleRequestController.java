package com.ayutrack.user;

import com.ayutrack.common.ApiResponse;
import com.ayutrack.common.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/role-requests")
public class RoleRequestController {

    private final RoleRequestService roleRequestService;

    public RoleRequestController(RoleRequestService roleRequestService) {
        this.roleRequestService = roleRequestService;
    }

    @GetMapping("/my")
    public ApiResponse<List<RoleRequestDtos.RoleRequestResponse>> myRequests(HttpServletRequest request) {
        return ApiResponse.ok(roleRequestService.listMyRequests(), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RoleRequestDtos.RoleRequestResponse>> submit(
            @Valid @RequestBody RoleRequestDtos.CreateRoleRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(
                        roleRequestService.submitMyRequest(req),
                        "Role request submitted",
                        RequestIdFilter.currentRequestId(request)
                ));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<RoleRequestDtos.RoleRequestListResponse> listAll(
            @RequestParam(required = false) RoleRequestStatus status,
            @RequestParam(required = false) RoleName requestedRole,
            @RequestParam(required = false) String search,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                roleRequestService.listAll(status, requestedRole, search),
                RequestIdFilter.currentRequestId(request)
        );
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<RoleRequestDtos.RoleRequestSummary> summary(HttpServletRequest request) {
        return ApiResponse.ok(roleRequestService.getSummary(), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<RoleRequestDtos.RoleRequestResponse> approve(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) RoleRequestDtos.ReviewRoleRequest body,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                roleRequestService.approve(id, body),
                "Role request approved",
                RequestIdFilter.currentRequestId(request)
        );
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<RoleRequestDtos.RoleRequestResponse> reject(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) RoleRequestDtos.ReviewRoleRequest body,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                roleRequestService.reject(id, body),
                "Role request rejected",
                RequestIdFilter.currentRequestId(request)
        );
    }
}
