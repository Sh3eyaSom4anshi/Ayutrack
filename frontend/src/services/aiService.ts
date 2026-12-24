import { apiClient, buildQuery } from "./apiClient";
import { normalizePredictionResult, normalizeShapResult } from "@/utils/aiNormalizers";
import type {
  AiReadinessResponse,
  ModelStatusInfo,
  NormalizedPrediction,
  PageResponse,
  ShapExplainResult,
  SyntheticPatientRecord,
  SyntheticTrialRecord,
} from "@/types/ctms";

export const aiService = {
  health(signal?: AbortSignal) {
    return apiClient.get<{ status: string; service: string; version: string; timestamp: string }>(
      "/api/ai/health",
      { signal },
    );
  },
  readiness(signal?: AbortSignal) {
    return apiClient.get<AiReadinessResponse>("/api/ai/readiness", { signal });
  },
  getModels(signal?: AbortSignal) {
    return apiClient.get<{ service: string; shap_available: boolean; models: ModelStatusInfo[] }>(
      "/api/ai/models",
      { signal },
    );
  },
  getSyntheticTrials(signal?: AbortSignal) {
    return apiClient.get<{ total: number; items: SyntheticTrialRecord[]; source: string }>(
      "/api/predictions/synthetic-trials",
      { signal },
    );
  },
  getSyntheticPatients(params: { trialId?: string; limit?: number } = {}, signal?: AbortSignal) {
    return apiClient.get<{ total: number; returned: number; items: SyntheticPatientRecord[]; source: string }>(
      `/api/predictions/synthetic-patients${buildQuery(params)}`,
      { signal },
    );
  },
  async predictSyntheticTrialDelay(
    trialId: string,
    opts: { includeExplanation?: boolean; topN?: number } = {},
  ): Promise<NormalizedPrediction> {
    const qs = buildQuery({
      includeExplanation: opts.includeExplanation ?? true,
      topN: opts.topN ?? 6,
    });
    const raw = await apiClient.post<Record<string, unknown>>(
      `/api/predictions/synthetic-trials/${encodeURIComponent(trialId)}/trial-delay/predict${qs}`,
    );
    return normalizePredictionResult(raw);
  },
  async predictSyntheticRecruitment(
    trialId: string,
    opts: { includeExplanation?: boolean; topN?: number } = {},
  ): Promise<NormalizedPrediction> {
    const qs = buildQuery({
      includeExplanation: opts.includeExplanation ?? true,
      topN: opts.topN ?? 3,
    });
    const raw = await apiClient.post<Record<string, unknown>>(
      `/api/predictions/synthetic-trials/${encodeURIComponent(trialId)}/recruitment/predict${qs}`,
    );
    return normalizePredictionResult(raw);
  },
  async predictSyntheticSaeRisk(
    participantId: string,
    opts: { modelName?: string; includeExplanation?: boolean; topN?: number } = {},
  ): Promise<NormalizedPrediction> {
    const qs = buildQuery({
      modelName: opts.modelName ?? "safety_signal_v3",
      includeExplanation: opts.includeExplanation ?? true,
      topN: opts.topN ?? 6,
    });
    const raw = await apiClient.post<Record<string, unknown>>(
      `/api/predictions/synthetic-patients/${encodeURIComponent(participantId)}/sae-risk/predict${qs}`,
    );
    return normalizePredictionResult(raw);
  },
  async predictTrialDelay(payload: {
    trialId: number;
    includeExplanation?: boolean;
    topNExplanations?: number;
  }): Promise<NormalizedPrediction> {
    const raw = await apiClient.post<Record<string, unknown>>("/api/predictions/trial-delay", {
      trialId: Number(payload.trialId),
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations: payload.topNExplanations ?? 6,
    });
    return normalizePredictionResult(raw);
  },
  async predictRecruitment(payload: {
    trialId: number;
    includeExplanation?: boolean;
    topNExplanations?: number;
  }): Promise<NormalizedPrediction> {
    const raw = await apiClient.post<Record<string, unknown>>(
      "/api/predictions/recruitment-shortfall",
      {
        trialId: Number(payload.trialId),
        includeExplanation: payload.includeExplanation ?? true,
        topNExplanations: payload.topNExplanations ?? 3,
      },
    );
    return normalizePredictionResult(raw);
  },
  async predictSafetyRisk(payload: {
    participantId: number;
    predictionDate?: string;
    predictionHorizonDays?: number;
    includeExplanation?: boolean;
    topNExplanations?: number;
  }): Promise<NormalizedPrediction> {
    const raw = await apiClient.post<Record<string, unknown>>("/api/predictions/sae-risk", {
      participantId: Number(payload.participantId),
      predictionDate: payload.predictionDate || undefined,
      predictionHorizonDays: payload.predictionHorizonDays ?? 30,
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations: payload.topNExplanations ?? 6,
    });
    return normalizePredictionResult(raw);
  },
  async predictSafetyRiskV1(payload: {
    participantId: number;
    predictionDate?: string;
    includeExplanation?: boolean;
    topNExplanations?: number;
  }): Promise<NormalizedPrediction> {
    const raw = await apiClient.post<Record<string, unknown>>("/api/predictions/sae-risk/v1", {
      participantId: Number(payload.participantId),
      predictionDate: payload.predictionDate || undefined,
      includeExplanation: payload.includeExplanation ?? true,
      topNExplanations: payload.topNExplanations ?? 5,
    });
    return normalizePredictionResult(raw);
  },
  async explainPrediction(payload: {
    recordId: string;
    modelName: string;
    features: Record<string, unknown>;
    topN?: number;
  }): Promise<ShapExplainResult> {
    const raw = await apiClient.post<Record<string, unknown>>("/api/predictions/shap/explain", {
      recordId: payload.recordId,
      modelName: payload.modelName,
      features: payload.features,
      topN: payload.topN ?? 6,
    });
    return normalizeShapResult(raw);
  },
  async listPredictionHistory(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    const page = await apiClient.get<PageResponse<Record<string, unknown>>>(
      `/api/predictions${buildQuery(params)}`,
      { signal },
    );
    return {
      ...page,
      items: (page.items || []).map(normalizePredictionResult),
    };
  },
};
