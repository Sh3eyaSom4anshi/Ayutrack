package com.ayutrack.clinicaltrial;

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
@RequestMapping("/api/trials")
public class ClinicalTrialController {

    private final ClinicalTrialService trialService;

    public ClinicalTrialController(ClinicalTrialService trialService) {
        this.trialService = trialService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ClinicalTrialDtos.TrialResponse>> create(
            @Valid @RequestBody ClinicalTrialDtos.TrialRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(trialService.create(req), "Clinical trial created", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'ETHICS_COMMITTEE', 'PHARMACOVIGILANCE', 'REGULATOR', 'VIEWER')")
    public ApiResponse<PageResponse<ClinicalTrialDtos.TrialResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TrialStatus status,
            @RequestParam(required = false) String phase,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "DESC") Sort.Direction direction,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(direction, sortBy));
        return ApiResponse.ok(trialService.list(search, status, phase, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'ETHICS_COMMITTEE', 'PHARMACOVIGILANCE', 'REGULATOR', 'VIEWER')")
    public ApiResponse<ClinicalTrialDtos.TrialResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(trialService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ClinicalTrialDtos.TrialResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ClinicalTrialDtos.TrialRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(trialService.update(id, req), "Clinical trial updated", RequestIdFilter.currentRequestId(request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ClinicalTrialDtos.TrialResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody ClinicalTrialDtos.TrialStatusRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(trialService.updateStatus(id, req), "Trial status updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        trialService.deactivateOrSoftDelete(id);
        return ApiResponse.ok(null, "Clinical trial deactivated", RequestIdFilter.currentRequestId(request));
    }
}
