package com.ayutrack.causality;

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
public class CausalityAssessmentController {

    private final CausalityAssessmentService causalityService;

    public CausalityAssessmentController(CausalityAssessmentService causalityService) {
        this.causalityService = causalityService;
    }

    @PostMapping("/causality-assessments")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'PHARMACOVIGILANCE')")
    public ResponseEntity<ApiResponse<CausalityDtos.CausalityAssessmentResponse>> create(
            @Valid @RequestBody CausalityDtos.CausalityAssessmentRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(causalityService.create(req),
                        "Investigator causality assessment recorded", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/causality-assessments")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'ETHICS_COMMITTEE', 'PHARMACOVIGILANCE', 'REGULATOR')")
    public ApiResponse<PageResponse<CausalityDtos.CausalityAssessmentResponse>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        return ApiResponse.ok(causalityService.list(pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/adverse-events/{id}/causality-assessments")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'ETHICS_COMMITTEE', 'PHARMACOVIGILANCE', 'REGULATOR')")
    public ApiResponse<List<CausalityDtos.CausalityAssessmentResponse>> listForAdverseEvent(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(causalityService.listForAdverseEvent(id), RequestIdFilter.currentRequestId(request));
    }
}
