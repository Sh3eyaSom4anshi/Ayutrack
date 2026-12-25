package com.ayutrack.adverseevent;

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
public class AdverseEventController {

    private final AdverseEventService aeService;

    public AdverseEventController(AdverseEventService aeService) {
        this.aeService = aeService;
    }

    @PostMapping("/adverse-events")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ResponseEntity<ApiResponse<AdverseEventDtos.AdverseEventResponse>> create(
            @Valid @RequestBody AdverseEventDtos.AdverseEventRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(aeService.create(req), "Adverse event recorded", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/adverse-events")
    public ApiResponse<PageResponse<AdverseEventDtos.AdverseEventResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Boolean serious,
            @RequestParam(required = false) EventSeverity severity,
            @RequestParam(required = false) EventStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 500),
                Sort.by(Sort.Direction.DESC, "eventDate").and(Sort.by(Sort.Direction.DESC, "id")));
        return ApiResponse.ok(aeService.list(trialId, serious, severity, status, search, pageable),
                RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/adverse-events/{id}")
    public ApiResponse<AdverseEventDtos.AdverseEventResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(aeService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/adverse-events/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<AdverseEventDtos.AdverseEventResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody AdverseEventDtos.AdverseEventRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(aeService.update(id, req), "Adverse event updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/adverse-events/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        aeService.delete(id);
        return ApiResponse.ok(null, "Adverse event deleted", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/adverse-events")
    public ApiResponse<List<AdverseEventDtos.AdverseEventResponse>> listForParticipant(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(aeService.listForParticipant(id), RequestIdFilter.currentRequestId(request));
    }
}
