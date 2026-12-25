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
    public ApiResponse<PageResponse<TreatmentExposureDtos.ExposureResponse>> list(
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) Long participantId,
            @RequestParam(required = false) ExposureStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 500),
                Sort.by(Sort.Direction.DESC, "startDate").and(Sort.by(Sort.Direction.DESC, "id")));
        return ApiResponse.ok(exposureService.list(trialId, participantId, status, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/treatment-exposures/{id}")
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

    @DeleteMapping("/treatment-exposures/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        exposureService.delete(id);
        return ApiResponse.ok(null, "Treatment exposure deleted", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/treatment-exposures")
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

    @DeleteMapping("/concomitant-medications/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Void> deleteConMed(@PathVariable Long id, HttpServletRequest request) {
        exposureService.deleteConcomitantMedication(id);
        return ApiResponse.ok(null, "Concomitant medication deleted", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/concomitant-medications")
    public ApiResponse<List<TreatmentExposureDtos.ConcomitantMedicationResponse>> listConMeds(
            @PathVariable Long id,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(exposureService.listConcomitantMedications(id), RequestIdFilter.currentRequestId(request));
    }
}
