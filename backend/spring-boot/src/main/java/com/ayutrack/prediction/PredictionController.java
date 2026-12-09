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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<PredictionDtos.PredictionResponse> predictSaeRiskV3(
            @Valid @RequestBody PredictionDtos.SaeRiskPredictionRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.predictSaeRiskV3(req),
                "SAE risk prediction completed", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/predictions/sae-risk/v1")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<AiClientDtos.ShapExplainClientResponse> explainWithShap(
            @Valid @RequestBody PredictionDtos.ShapExplainRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(predictionService.explainWithShap(req),
                "SHAP explanation generated", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/predictions")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
    public ApiResponse<PredictionDtos.PredictionResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getById(id), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/participants/{id}/predictions")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
    public ApiResponse<Map<String, Object>> getModels(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getModelsCatalog(), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/health")
    public ApiResponse<Map<String, Object>> getAiHealth(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getAiHealth(), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/readiness")
    public ApiResponse<Map<String, Object>> getAiReadiness(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getAiReadiness(), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/digital-twin/trials/{trialId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'REGULATOR')")
    public ApiResponse<Map<String, Object>> computeLiveDigitalTwin(@PathVariable Long trialId, HttpServletRequest request) {
        return ApiResponse.ok(predictionService.computeLiveDigitalTwin(trialId), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/ai/digital-twin/synthetic/{trialCode}")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'CLINICAL_MONITOR', 'REGULATOR')")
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
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'PHARMACOVIGILANCE', 'REGULATOR')")
    public ApiResponse<Map<String, Object>> getFederatedResults(HttpServletRequest request) {
        return ApiResponse.ok(predictionService.getFederatedResults(), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/predictions/synthetic-trials")
    public ApiResponse<Map<String, Object>> getSyntheticTrials(
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                predictionService.getSyntheticTrials(),
                RequestIdFilter.currentRequestId(request)
        );
    }

    @PostMapping("/predictions/synthetic-trials/{trialId}/trial-delay/predict")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Map<String, Object>> predictSyntheticTrial(
            @PathVariable String trialId,
            @RequestParam(required = false) Boolean includeExplanation,
            @RequestParam(required = false) Integer topN,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                predictionService.predictSyntheticTrial(
                        trialId, includeExplanation, topN
                ),
                "Synthetic trial delay prediction completed",
                RequestIdFilter.currentRequestId(request)
        );
    }

    @PostMapping("/predictions/synthetic-trials/{trialId}/recruitment/predict")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Map<String, Object>> predictSyntheticRecruitment(
            @PathVariable String trialId,
            @RequestParam(required = false) Boolean includeExplanation,
            @RequestParam(required = false) Integer topN,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                predictionService.predictSyntheticRecruitment(
                        trialId, includeExplanation, topN
                ),
                "Synthetic recruitment shortfall prediction completed",
                RequestIdFilter.currentRequestId(request)
        );
    }

    @GetMapping("/predictions/synthetic-patients")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<Map<String, Object>> getSyntheticPatients(
            @RequestParam(required = false) String trialId,
            @RequestParam(required = false) Integer limit,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                predictionService.getSyntheticPatients(trialId, limit),
                RequestIdFilter.currentRequestId(request)
        );
    }

    @PostMapping("/predictions/synthetic-patients/{participantId}/sae-risk/predict")
    @PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR', 'PHARMACOVIGILANCE')")
    public ApiResponse<Map<String, Object>> predictSyntheticSaeRisk(
            @PathVariable String participantId,
            @RequestParam(required = false, defaultValue = "safety_signal_v3") String modelName,
            @RequestParam(required = false) Boolean includeExplanation,
            @RequestParam(required = false) Integer topN,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(
                predictionService.predictSyntheticSaeRisk(
                        participantId, modelName, includeExplanation, topN
                ),
                "Synthetic SAE risk prediction completed",
                RequestIdFilter.currentRequestId(request)
        );
    }
}
