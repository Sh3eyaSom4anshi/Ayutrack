package com.ayutrack.participant;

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
@RequestMapping("/api")
public class ParticipantController {

    private final ParticipantService participantService;

    public ParticipantController(ParticipantService participantService) {
        this.participantService = participantService;
    }

    @PostMapping("/participants")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ParticipantDtos.ParticipantResponse>> create(
            @Valid @RequestBody ParticipantDtos.ParticipantRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(participantService.create(req), "Participant created", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/participants")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<PageResponse<ParticipantDtos.ParticipantResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Long siteId,
            @RequestParam(required = false) EnrollmentStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.ASC, "id"));
        return ApiResponse.ok(participantService.list(trialId, siteId, status, search, pageable),
                RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<ParticipantDtos.ParticipantResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(participantService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/participants/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ParticipantDtos.ParticipantResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ParticipantDtos.ParticipantRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(participantService.update(id, req), "Participant updated", RequestIdFilter.currentRequestId(request));
    }

    @PatchMapping("/participants/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ParticipantDtos.ParticipantResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody ParticipantDtos.ParticipantStatusRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(participantService.updateStatus(id, req), "Participant status updated", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/trials/{trialId}/participants")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<PageResponse<ParticipantDtos.ParticipantResponse>> listForTrial(
            @PathVariable Long trialId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.ASC, "id"));
        return ApiResponse.ok(participantService.listForTrial(trialId, pageable), RequestIdFilter.currentRequestId(request));
    }
}
