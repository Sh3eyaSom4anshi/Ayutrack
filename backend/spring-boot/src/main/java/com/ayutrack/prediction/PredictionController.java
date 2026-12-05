package com.ayutrack.prediction;

import com.ayutrack.aiintegration.AiClientDtos;
import com.ayutrack.common.ApiResponse;
import com.ayutrack.common.PageResponse;
import com.ayutrack.common.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class PredictionController {

    private final PredictionService predictionService;

    public PredictionController(PredictionService predictionService) {
        this.predictionService = predictionService;
    }

    @PostMapping("/predictions/sae-risk")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<PredictionDtos.PredictionResponse> predictSaeRiskV3(
            @Valid @RequestBody PredictionDtos.SaeRiskPredictionRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.predictSaeRiskV3(req),
                "SAE risk prediction completed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/predictions/sae-risk/v1")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<PredictionDtos.PredictionResponse> predictSaeRiskV1(
            @Valid @RequestBody PredictionDtos.SaeRiskPredictionRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.predictSaeRiskV1(req),
                "Legacy v1 SAE risk prediction completed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/predictions/trial-delay")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<PredictionDtos.PredictionResponse> predictTrialDelay(
            @Valid @RequestBody PredictionDtos.TrialPredictionRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.predictTrialDelay(req),
                "Trial delay prediction completed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/predictions/recruitment-shortfall")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<PredictionDtos.PredictionResponse> predictRecruitment(
            @Valid @RequestBody PredictionDtos.TrialPredictionRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.predictRecruitment(req),
                "Recruitment shortfall prediction completed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/predictions/shap/explain")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<AiClientDtos.ShapExplainClientResponse> explainWithShap(
            @Valid @RequestBody PredictionDtos.ShapExplainRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.explainWithShap(req),
                "SHAP explanation generated", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/predictions")
    public ApiResponse<PageResponse<PredictionDtos.PredictionResponse>> listHistory(
            @RequestParam(required = false) Long participantId,
            @RequestParam(required = false) Long trialId,
            @RequestParam(required = false) PredictionType predictionType,
            @RequestParam(required = false) PredictionStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "predictionTimestamp"));
        return ApiResponse.ok(predictionService.listHistory(participantId, trialId, predictionType, status, pageable),
                RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/predictions/{id}")
    public ApiResponse<PredictionDtos.PredictionResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getById(id), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/predictions")
    public ApiResponse<PageResponse<PredictionDtos.PredictionResponse>> listForParticipant(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "predictionTimestamp"));
        return ApiResponse.ok(predictionService.listForParticipant(id, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/trials/{id}/predictions")
    public ApiResponse<PageResponse<PredictionDtos.PredictionResponse>> listForTrial(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "predictionTimestamp"));
        return ApiResponse.ok(predictionService.listForTrial(id, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/models")
    public ApiResponse<Map<String, Object>> getModels(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getModelsCatalog(), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/digital-twin/trials/{trialId}")
    public ApiResponse<Map<String, Object>> computeLiveDigitalTwin(@PathVariable Long trialId, HttpServletRequest request) {
        return ApiResponse.ok(predictionService.computeLiveDigitalTwin(trialId), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/digital-twin/synthetic/{trialCode}")
    public ApiResponse<Map<String, Object>> getSyntheticDigitalTwin(@PathVariable String trialCode, HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getSyntheticDigitalTwin(trialCode), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/ai/digital-twin/simulate")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Map<String, Object>> simulateWhatIf(
            @Valid @RequestBody PredictionDtos.WhatIfRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.simulateWhatIf(req), RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/ai/federated-learning/simulate")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR')")
    public ApiResponse<Map<String, Object>> runFederatedSimulation(
            @RequestBody(required = false) PredictionDtos.FederatedSimulateRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.runFederatedSimulation(req), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/federated-learning/results")
    public ApiResponse<Map<String, Object>> getFederatedResults(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getFederatedResults(), RequestIdFilter.currentRequestId(request));
    }
}
