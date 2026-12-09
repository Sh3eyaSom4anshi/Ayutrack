package com.ayutrack.researchsite;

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
public class ResearchSiteController {

    private final ResearchSiteService siteService;

    public ResearchSiteController(ResearchSiteService siteService) {
        this.siteService = siteService;
    }

    @PostMapping("/sites")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ResearchSiteDtos.SiteResponse>> create(
            @Valid @RequestBody ResearchSiteDtos.SiteRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(siteService.create(req), "Research site created", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/sites")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'REGULATOR')")
    public ApiResponse<PageResponse<ResearchSiteDtos.SiteResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.ASC, "id"));
        return ApiResponse.ok(siteService.list(search, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/sites/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'REGULATOR')")
    public ApiResponse<ResearchSiteDtos.SiteResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(siteService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/sites/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ResearchSiteDtos.SiteResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ResearchSiteDtos.SiteRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(siteService.update(id, req), "Research site updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/sites/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        siteService.delete(id);
        return ApiResponse.ok(null, "Research site deleted", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/trials/{trialId}/sites/{siteId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ResearchSiteDtos.TrialSiteResponse>> assignToTrial(
            @PathVariable Long trialId,
            @PathVariable Long siteId,
            @Valid @RequestBody(required = false) ResearchSiteDtos.AssignSiteRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(siteService.assignToTrial(trialId, siteId, req),
                        "Site associated with trial", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/trials/{trialId}/sites")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'ETHICS_COMMITTEE', 'PHARMACOVIGILANCE', 'REGULATOR', 'VIEWER')")
    public ApiResponse<List<ResearchSiteDtos.TrialSiteResponse>> listForTrial(
            @PathVariable Long trialId,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(siteService.listForTrial(trialId), RequestIdFilter.currentRequestId(request));
    }
}
