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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR')")
    public ApiResponse<PageResponse<VisitDtos.VisitResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Long participantId,
            @RequestParam(required = false) VisitStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "scheduledDate"));
        return ApiResponse.ok(visitService.list(trialId, participantId, status, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/visits/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR')")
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

    @GetMapping("/participants/{id}/visits")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR')")
    public ApiResponse<List<VisitDtos.VisitResponse>> listForParticipant(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(visitService.listForParticipant(id), RequestIdFilter.currentRequestId(request));
    }
}
