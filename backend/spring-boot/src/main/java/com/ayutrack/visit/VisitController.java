package com.ayutrack.visit;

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

import java.util.List;

@RestController
@RequestMapping("/api")
public class VisitController {

    private final VisitService visitService;

    public VisitController(VisitService visitService) {
        this.visitService = visitService;
    }

    @PostMapping("/visits")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<VisitDtos.VisitResponse>> create(
            @Valid @RequestBody VisitDtos.VisitRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(visitService.create(req), "Visit recorded", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/visits")
    public ApiResponse<PageResponse<VisitDtos.VisitResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Long participantId,
            @RequestParam(required = false) VisitStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 1000),
                Sort.by(Sort.Direction.DESC, "scheduledDate").and(Sort.by(Sort.Direction.DESC, "id")));
        return ApiResponse.ok(visitService.list(trialId, participantId, status, search, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/visits/{id}")
    public ApiResponse<VisitDtos.VisitResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(visitService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/visits/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<VisitDtos.VisitResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody VisitDtos.VisitRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(visitService.update(id, req), "Visit updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/visits/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        visitService.delete(id);
        return ApiResponse.ok(null, "Visit deleted", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/visits")
    public ApiResponse<List<VisitDtos.VisitResponse>> listForParticipant(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(visitService.listForParticipant(id), RequestIdFilter.currentRequestId(request));
    }
}
