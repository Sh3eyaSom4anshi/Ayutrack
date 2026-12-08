import { apiClient, buildQuery } from "./apiClient";
import { trialService } from "./trialService";
import { participantService } from "./participantService";

export const aiService = {
  // AI system status & catalog (via Spring Boot)
  health: () => apiClient.get("/api/ai/health"),
  readiness: () => apiClient.get("/api/ai/readiness"),
  getModels: () => apiClient.get("/api/ai/models"),

  // Live CTMS entities (MySQL via Spring Boot)
  getTrials: () =>
    trialService.list({
      page: 0,
      size: 100,
      sortBy: "id",
      direction: "DESC",
    }),
  getParticipants: () =>
    participantService.list({
      page: 0,
      size: 100,
    }),

  // Synthetic datasets (CSV via Spring Boot -> FastAPI)
  getSyntheticTrials: () => apiClient.get("/api/predictions/synthetic-trials"),
  getSyntheticPatients: (params = {}) =>
    apiClient.get(`/api/predictions/synthetic-patients${buildQuery(params)}`),

  // Synthetic predictions (via Spring Boot -> FastAPI)
  predictSyntheticTrialDelay: (trialId, options = {}) => {
    const query = buildQuery({
      includeExplanation: options.includeExplanation ?? true,
      topN: options.topN ?? 6,
    });
    return apiClient.post(
      `/api/predictions/synthetic-trials/${encodeURIComponent(trialId)}/trial-delay/predict${query}`,
    );
  },

  predictSyntheticRecruitment: (trialId, options = {}) => {
    const query = buildQuery({
      includeExplanation: options.includeExplanation ?? true,
      topN: options.topN ?? 3,
    });
    return apiClient.post(
      `/api/predictions/synthetic-trials/${encodeURIComponent(trialId)}/recruitment/predict${query}`,
    );
  },

  predictSyntheticSaeRisk: (participantId, options = {}) => {
    const query = buildQuery({
      modelName: options.modelName ?? "safety_signal_v3",
      includeExplanation: options.includeExplanation ?? true,
      topN: options.topN ?? 5,
    });
    return apiClient.post(
      `/api/predictions/synthetic-patients/${encodeURIComponent(participantId)}/sae-risk/predict${query}`,
    );
  },

  // Live CTMS predictions (via Spring Boot)
  predictTrialDelay: (payload) =>
    apiClient.post("/api/predictions/trial-delay", {
      trialId: Number(payload.trialId ?? payload.trial_id),
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations:
        payload.topNExplanations ?? payload.top_n_explanations ?? 6,
    }),

  predictRecruitment: (payload) =>
    apiClient.post("/api/predictions/recruitment-shortfall", {
      trialId: Number(payload.trialId ?? payload.trial_id),
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations:
        payload.topNExplanations ?? payload.top_n_explanations ?? 3,
    }),

  predictSafetyRisk: (payload) =>
    apiClient.post("/api/predictions/sae-risk", {
      participantId: Number(payload.participantId ?? payload.participant_id),
      predictionDate: payload.predictionDate,
      predictionHorizonDays: payload.predictionHorizonDays ?? 30,
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations:
        payload.topNExplanations ?? payload.top_n_explanations ?? 5,
    }),

  predictSafetyRiskV1: (payload) =>
    apiClient.post("/api/predictions/sae-risk/v1", {
      participantId: Number(payload.participantId ?? payload.participant_id),
      predictionDate: payload.predictionDate,
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations:
        payload.topNExplanations ?? payload.top_n_explanations ?? 5,
    }),

  listPredictionHistory: (params = {}) =>
    apiClient.get(`/api/predictions${buildQuery(params)}`),

  // SHAP explainability (via Spring Boot -> FastAPI)
  explainPrediction: (payload) =>
    apiClient.post("/api/predictions/shap/explain", {
      recordId: payload.recordId ?? payload.record_id,
      modelName: payload.modelName ?? payload.model_name,
      features: payload.features,
      topN: payload.topN ?? payload.top_n ?? 5,
    }),

  // Digital Twin (via Spring Boot -> FastAPI)
  getDigitalTwin: (trialCode) =>
    apiClient.get(
      `/api/ai/digital-twin/synthetic/${encodeURIComponent(trialCode)}`,
    ),

  getLiveDigitalTwin: (trialId) =>
    apiClient.get(
      `/api/ai/digital-twin/trials/${encodeURIComponent(trialId)}`,
    ),

  simulateDigitalTwin: (payload) =>
    apiClient.post("/api/ai/digital-twin/simulate", {
      trialCode: payload.trialCode ?? payload.trial_id,
      recruitmentBoostPct: Number(
        payload.recruitmentBoostPct ?? payload.recruitment_boost_pct ?? 0,
      ),
      overdueReductionPct: Number(
        payload.overdueReductionPct ?? payload.overdue_reduction_pct ?? 0,
      ),
      addTier1Sites: Number(
        payload.addTier1Sites ?? payload.add_tier1_sites ?? 0,
      ),
    }),

  // Federated Learning (via Spring Boot -> FastAPI)
  runFederatedSimulation: (payload = {}) =>
    apiClient.post("/api/ai/federated-learning/simulate", payload),

  getFederatedResults: () =>
    apiClient.get("/api/ai/federated-learning/results"),
};
