package com.ayutrack.aiintegration;

import com.ayutrack.config.AppProperties;
import com.ayutrack.exception.AiServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;
import java.util.function.Supplier;

@Component
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final RestClient restClient;
    private final AppProperties appProperties;

    public AiServiceClient(RestClient aiServiceRestClient, AppProperties appProperties) {
        this.restClient = aiServiceRestClient;
        this.appProperties = appProperties;
    }

    public AiClientDtos.AiPredictionClientResponse predictSaeV3(
            AiClientDtos.SaeRiskV3AiRequest payload, String requestId
    ) {
        return post("/api/v1/ai/sae-risk/predict", payload, requestId, AiClientDtos.AiPredictionClientResponse.class);
    }

    public AiClientDtos.AiPredictionClientResponse predictSaeV1(
            AiClientDtos.SaeRiskV1AiRequest payload, String requestId
    ) {
        return post("/api/v1/ai/sae-risk/v1/predict", payload, requestId, AiClientDtos.AiPredictionClientResponse.class);
    }

    public AiClientDtos.AiPredictionClientResponse predictTrialDelay(
            AiClientDtos.TrialDelayAiRequest payload, String requestId
    ) {
        return post("/api/v1/ai/trial-delay/predict", payload, requestId, AiClientDtos.AiPredictionClientResponse.class);
    }

    public AiClientDtos.AiPredictionClientResponse predictRecruitment(
            AiClientDtos.RecruitmentAiRequest payload, String requestId
    ) {
        return post("/api/v1/ai/recruitment/predict", payload, requestId, AiClientDtos.AiPredictionClientResponse.class);
    }

    public AiClientDtos.ShapExplainClientResponse explainWithShap(
            AiClientDtos.ShapExplainAiRequest payload, String requestId
    ) {
        return post("/api/v1/ai/shap/explain", payload, requestId, AiClientDtos.ShapExplainClientResponse.class);
    }

    public Map<String, Object> getModelsCatalog(String requestId) {
        return getMap("/api/v1/ai/models", requestId, true);
    }
    public Map<String, Object> getSyntheticTrials(String requestId) {
    return getMap("/api/v1/ai/synthetic-trials", requestId, true);
}

public Map<String, Object> predictSyntheticTrial(
        String trialId,
        boolean includeExplanation,
        int topN,
        String requestId
) {
    String uri = "/api/v1/ai/synthetic-trials/"
            + org.springframework.web.util.UriUtils.encodePathSegment(
                    trialId, java.nio.charset.StandardCharsets.UTF_8)
            + "/trial-delay/predict"
            + "?include_explanation=" + includeExplanation
            + "&top_n_explanations=" + topN;

        return postMap(uri, Map.of(), requestId);
    }

    public Map<String, Object> predictSyntheticRecruitment(
            String trialId,
            boolean includeExplanation,
            int topN,
            String requestId
    ) {
        String uri = "/api/v1/ai/synthetic-trials/"
                + org.springframework.web.util.UriUtils.encodePathSegment(
                        trialId, java.nio.charset.StandardCharsets.UTF_8)
                + "/recruitment/predict"
                + "?include_explanation=" + includeExplanation
                + "&top_n_explanations=" + topN;

        return postMap(uri, Map.of(), requestId);
    }

    public Map<String, Object> getSyntheticPatients(String trialId, int limit, String requestId) {
        StringBuilder uri = new StringBuilder("/api/v1/ai/synthetic-patients?limit=").append(limit);
        if (trialId != null && !trialId.isBlank()) {
            uri.append("&trial_id=").append(org.springframework.web.util.UriUtils.encodeQueryParam(
                    trialId, java.nio.charset.StandardCharsets.UTF_8));
        }
        return getMap(uri.toString(), requestId, true);
    }

    public Map<String, Object> predictSyntheticSaeRisk(
            String participantId,
            String modelName,
            boolean includeExplanation,
            int topN,
            String requestId
    ) {
        String uri = "/api/v1/ai/synthetic-patients/"
                + org.springframework.web.util.UriUtils.encodePathSegment(
                        participantId, java.nio.charset.StandardCharsets.UTF_8)
                + "/sae-risk/predict"
                + "?model_name=" + org.springframework.web.util.UriUtils.encodeQueryParam(
                        modelName != null && !modelName.isBlank() ? modelName : "safety_signal_v3",
                        java.nio.charset.StandardCharsets.UTF_8)
                + "&include_explanation=" + includeExplanation
                + "&top_n_explanations=" + topN;

        return postMap(uri, Map.of(), requestId);
    }

    public Map<String, Object> getAiHealth(String requestId) {
        return getMap("/health", requestId, false);
    }

    public Map<String, Object> getAiReadiness(String requestId) {
        return getMap("/ready", requestId, false);
    }

    public Map<String, Object> getSyntheticTrialTwin(String trialCode, String requestId) {
        return getMap("/api/v1/ai/digital-twin/trials/" + trialCode, requestId, true);
    }

    public Map<String, Object> computeLiveTrialTwin(
            AiClientDtos.LiveDigitalTwinComputeRequest payload, String requestId
    ) {
        return postMap("/api/v1/ai/digital-twin/compute", payload, requestId);
    }

    public Map<String, Object> simulateWhatIf(
            AiClientDtos.WhatIfSimulationAiRequest payload, String requestId
    ) {
        return postMap("/api/v1/ai/digital-twin/simulate", payload, requestId);
    }

    public Map<String, Object> runFederatedSimulation(
            AiClientDtos.FederatedSimulateAiRequest payload, String requestId
    ) {
        return postMap("/api/v1/ai/federated-learning/simulate", payload, requestId);
    }

    public Map<String, Object> getFederatedResults(String requestId) {
        return getMap("/api/v1/ai/federated-learning/results", requestId, true);
    }

    private <T> T post(String uri, Object payload, String requestId, Class<T> responseType) {
        return execute(() -> restClient.post()
                .uri(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + appProperties.getAi().getInternalToken())
                .header("X-Request-ID", requestId)
                .body(payload)
                .retrieve()
                .body(responseType), uri, requestId);
    }

    private Map<String, Object> postMap(String uri, Object payload, String requestId) {
        return execute(() -> restClient.post()
                .uri(uri)
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + appProperties.getAi().getInternalToken())
                .header("X-Request-ID", requestId)
                .body(payload)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {}), uri, requestId);
    }

    private Map<String, Object> getMap(String uri, String requestId, boolean includeInternalToken) {
        return execute(() -> {
            RestClient.RequestHeadersSpec<?> spec = restClient.get()
                    .uri(uri)
                    .header("X-Request-ID", requestId);
            if (includeInternalToken) {
                spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + appProperties.getAi().getInternalToken());
            }
            return spec.retrieve().body(new ParameterizedTypeReference<>() {});
        }, uri, requestId);
    }

    private <T> T execute(Supplier<T> call, String uri, String requestId) {
        try {
            T result = call.get();
            if (result == null) {
                throw new AiServiceException("Empty response from AI service", HttpStatus.BAD_GATEWAY, "AI_EMPTY_RESPONSE");
            }
            return result;
        } catch (RestClientResponseException ex) {
            HttpStatusCode code = ex.getStatusCode();
            log.warn("AI service returned HTTP {} on {} [requestId={}]", code.value(), uri, requestId);
            if (code.value() == 401 || code.value() == 403) {
                throw new AiServiceException("Internal AI service authentication failed",
                        HttpStatus.BAD_GATEWAY, "AI_AUTH_ERROR", ex);
            }
            if (code.value() == 404) {
                throw new AiServiceException("Requested AI resource was not found",
                        HttpStatus.NOT_FOUND, "AI_RESOURCE_NOT_FOUND", ex);
            }
            if (code.value() == 422 || code.value() == 400) {
                throw new AiServiceException("AI service rejected prediction input: " + ex.getResponseBodyAsString(),
                        HttpStatus.UNPROCESSABLE_ENTITY, "AI_VALIDATION_ERROR", ex);
            }
            if (code.value() == 503) {
                throw new AiServiceException("AI model or service is currently unavailable",
                        HttpStatus.SERVICE_UNAVAILABLE, "AI_MODEL_UNAVAILABLE", ex);
            }
            throw new AiServiceException("AI service error (" + code.value() + ")",
                    HttpStatus.BAD_GATEWAY, "AI_UPSTREAM_ERROR", ex);
        } catch (ResourceAccessException ex) {
            log.error("AI service connection/timeout failure on {} [requestId={}]: {}", uri, requestId, ex.getMessage());
            throw new AiServiceException("AI service is unreachable or timed out",
                    HttpStatus.SERVICE_UNAVAILABLE, "AI_SERVICE_UNAVAILABLE", ex);
        } catch (AiServiceException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Unexpected AI client error on {} [requestId={}]", uri, requestId, ex);
            throw new AiServiceException("Failed to process AI service response",
                    HttpStatus.BAD_GATEWAY, "AI_CLIENT_ERROR", ex);
        }
    }
}
