package com.ayutrack.treatmentexposure;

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
public class TreatmentExposureController {

    private final TreatmentExposureService exposureService;

    public TreatmentExposureController(TreatmentExposureService exposureService) {
        this.exposureService = exposureService;
    }

    @PostMapping("/treatment-exposures")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<TreatmentExposureDtos.ExposureResponse>> create(
            @Valid @RequestBody TreatmentExposureDtos.ExposureRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(exposureService.create(req), "Treatment exposure recorded", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/treatment-exposures")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<PageResponse<TreatmentExposureDtos.ExposureResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Long participantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "startDate"));
        return ApiResponse.ok(exposureService.list(trialId, participantId, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/treatment-exposures/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<TreatmentExposureDtos.ExposureResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(exposureService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/treatment-exposures/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<TreatmentExposureDtos.ExposureResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody TreatmentExposureDtos.ExposureRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(exposureService.update(id, req), "Treatment exposure updated", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/treatment-exposures")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<List<TreatmentExposureDtos.ExposureResponse>> listForParticipant(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(exposureService.listForParticipant(id), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/concomitant-medications")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<TreatmentExposureDtos.ConcomitantMedicationResponse>> addConMed(
            @Valid @RequestBody TreatmentExposureDtos.ConcomitantMedicationRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(exposureService.addConcomitantMedication(req),
                        "Concomitant medication recorded", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/participants/{id}/concomitant-medications")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<List<TreatmentExposureDtos.ConcomitantMedicationResponse>> listConMeds(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(exposureService.listConcomitantMedications(id), RequestIdFilter.currentRequestId(request));
    }
}
