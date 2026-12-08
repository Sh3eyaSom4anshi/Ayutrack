export function normalizeFeatureContributions(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item, idx) => {
    const shapVal = Number(
      item.shap_value ?? item.shapValue ?? item.contribution ?? 0,
    );
    const direction =
      item.direction ||
      (shapVal > 0.005
        ? "INCREASES_RISK"
        : shapVal < -0.005
          ? "DECREASES_RISK"
          : "MINIMAL");
    return {
      feature: item.feature || item.feature_name || item.name || `feature_${idx + 1}`,
      description: item.description || item.feature || `Feature ${idx + 1}`,
      value: item.value ?? null,
      shapValue: Number.isFinite(shapVal) ? shapVal : 0,
      direction,
    };
  });
}

export function normalizePredictionResult(raw) {
  if (!raw) return null;
  const prob = raw.predicted_probability ?? raw.predictedProbability ?? null;
  const riskScore = raw.risk_score ?? raw.riskScore ?? null;
  return {
    id: raw.id ?? null,
    requestId: raw.request_id ?? raw.requestId ?? null,
    recordId:
      raw.record_id ??
      raw.recordId ??
      raw.trialCode ??
      raw.participantCode ??
      null,
    modelName: raw.model_name ?? raw.modelName ?? null,
    modelVersion: raw.model_version ?? raw.modelVersion ?? null,
    predictionType: raw.prediction_type ?? raw.predictionType ?? null,
    predictionHorizonDays:
      raw.prediction_horizon_days ?? raw.predictionHorizonDays ?? null,
    predictedClass: raw.predicted_class ?? raw.predictedClass ?? null,
    predictedProbability: prob !== null ? Number(prob) : null,
    riskScore: riskScore !== null ? Number(riskScore) : null,
    riskCategory: raw.risk_category ?? raw.riskCategory ?? null,
    shapAvailable: raw.shap_available ?? raw.shapAvailable ?? true,
    explanation: Array.isArray(raw.explanation) ? raw.explanation : [],
    featureContributions: normalizeFeatureContributions(
      raw.feature_contributions ?? raw.featureContributions,
    ),
    disclaimer: raw.disclaimer ?? null,
    timestamp: raw.timestamp ?? raw.predictionTimestamp ?? null,
  };
}

export function normalizeShapResult(raw) {
  if (!raw) return null;
  return {
    requestId: raw.request_id ?? raw.requestId ?? null,
    recordId: raw.record_id ?? raw.recordId ?? null,
    modelName: raw.model_name ?? raw.modelName ?? null,
    modelVersion: raw.model_version ?? raw.modelVersion ?? null,
    explanationMethod:
      raw.explanation_method ?? raw.explanationMethod ?? "SHAP_EXPLAINER",
    explanation: Array.isArray(raw.explanation) ? raw.explanation : [],
    featureContributions: normalizeFeatureContributions(
      raw.feature_contributions ?? raw.featureContributions,
    ),
    disclaimer: raw.disclaimer ?? null,
    timestamp: raw.timestamp ?? null,
  };
}
