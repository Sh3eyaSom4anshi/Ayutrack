import type {
  FeatureContribution,
  NormalizedPrediction,
  ShapExplainResult,
} from "@/types/ctms";

export function normalizeFeatureContributions(rawList: unknown): FeatureContribution[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item: Record<string, unknown>, idx: number) => {
    const shapVal = Number(item.shap_value ?? item.shapValue ?? item.contribution ?? 0);
    const direction =
      (item.direction as string) ||
      (shapVal > 0.005 ? "INCREASES_RISK" : shapVal < -0.005 ? "DECREASES_RISK" : "MINIMAL");
    return {
      feature: String(item.feature || item.feature_name || item.name || `feature_${idx + 1}`),
      description: String(item.description || item.feature || `Feature ${idx + 1}`),
      value: item.value ?? null,
      shapValue: Number.isFinite(shapVal) ? shapVal : 0,
      direction,
    };
  });
}

export function normalizePredictionResult(raw: Record<string, unknown>): NormalizedPrediction {
  const prob = raw.predicted_probability ?? raw.predictedProbability ?? null;
  const score = raw.risk_score ?? raw.riskScore ?? null;
  return {
    id: (raw.id as number | null) ?? null,
    requestId: (raw.request_id ?? raw.requestId ?? null) as string | null,
    recordId: String(raw.record_id ?? raw.recordId ?? raw.trialCode ?? raw.participantCode ?? "—"),
    trialId: (raw.trialId as number | null) ?? null,
    trialCode: (raw.trialCode as string | null) ?? null,
    participantId: (raw.participantId as number | null) ?? null,
    participantCode: (raw.participantCode as string | null) ?? null,
    modelName: String(raw.model_name ?? raw.modelName ?? "unknown"),
    modelVersion: String(raw.model_version ?? raw.modelVersion ?? "—"),
    predictionType: (raw.prediction_type ?? raw.predictionType ?? null) as string | null,
    predictionHorizonDays: (raw.prediction_horizon_days ?? raw.predictionHorizonDays ?? null) as number | null,
    predictedClass:
      raw.predicted_class !== undefined && raw.predicted_class !== null
        ? Number(raw.predicted_class)
        : raw.predictedClass !== undefined && raw.predictedClass !== null
          ? Number(raw.predictedClass)
          : null,
    predictedProbability: prob !== null ? Number(prob) : null,
    riskScore: score !== null ? Number(score) : null,
    riskCategory: (raw.risk_category ?? raw.riskCategory ?? null) as string | null,
    predictionStatus: (raw.predictionStatus ?? "SUCCESS") as "SUCCESS" | "FAILED",
    shapAvailable: Boolean(raw.shap_available ?? raw.shapAvailable ?? true),
    explanation: Array.isArray(raw.explanation) ? (raw.explanation as string[]) : [],
    featureContributions: normalizeFeatureContributions(
      raw.feature_contributions ?? raw.featureContributions,
    ),
    disclaimer: (raw.disclaimer ?? null) as string | null,
    timestamp: (raw.timestamp ?? raw.predictionTimestamp ?? null) as string | null,
    errorDetails: (raw.errorDetails ?? null) as string | null,
  };
}

export function normalizeShapResult(raw: Record<string, unknown>): ShapExplainResult {
  return {
    requestId: (raw.request_id ?? raw.requestId ?? "") as string,
    recordId: String(raw.record_id ?? raw.recordId ?? "—"),
    modelName: String(raw.model_name ?? raw.modelName ?? ""),
    modelVersion: String(raw.model_version ?? raw.modelVersion ?? "—"),
    explanationMethod: String(raw.explanation_method ?? raw.explanationMethod ?? "SHAP_EXPLAINER"),
    explanation: Array.isArray(raw.explanation) ? (raw.explanation as string[]) : [],
    featureContributions: normalizeFeatureContributions(
      raw.feature_contributions ?? raw.featureContributions,
    ),
    disclaimer: String(raw.disclaimer ?? ""),
    timestamp: String(raw.timestamp ?? ""),
  };
}
