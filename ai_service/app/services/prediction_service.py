"""Service layer for AI predictions and SHAP explanations."""

from datetime import datetime, timezone
from ai_service.app.integrations.ai_engine_adapter import ai_adapter
from ai_service.app.schemas.prediction import (
    FeatureContribution,
    PredictionResponse,
    RecruitmentShortfallRequest,
    SaeRiskV1Request,
    SaeRiskV3Request,
    ShapExplainRequest,
    ShapExplainResponse,
    TrialDelayRequest,
)

SAE_DISCLAIMER = (
    "Statistical future SAE risk estimate for proactive monitoring only; "
    "not a medical diagnosis or clinical causality determination."
)
TRIAL_DISCLAIMER = (
    "Prototype statistical operational risk estimate from synthetic trial data; "
    "requires retraining on live study outcomes prior to production decisions."
)


def predict_sae_v3(req: SaeRiskV3Request, request_id: str) -> PredictionResponse:
    payload = req.model_dump(exclude={"prediction_horizon_days", "include_explanation", "top_n_explanations"})
    payload["product_category"] = req.product_category.value
    res = ai_adapter.run_prediction(
        model_name="safety_signal_v3",
        payload=payload,
        include_explanation=req.include_explanation,
        top_n=req.top_n_explanations,
    )
    return PredictionResponse(
        request_id=request_id,
        record_id=res["record_id"],
        model_name=res["model_name"],
        model_version=res["model_version"],
        prediction_type="SAE_RISK_V3",
        prediction_horizon_days=req.prediction_horizon_days,
        predicted_class=res["predicted_class"],
        predicted_probability=res["predicted_probability"],
        risk_score=res["risk_score"],
        risk_category=res["risk_category"],
        shap_available=res["shap_available"],
        explanation=res["explanation"],
        feature_contributions=[FeatureContribution(**c) for c in res["feature_contributions"]],
        disclaimer=SAE_DISCLAIMER,
        timestamp=res["timestamp"],
    )


def predict_sae_v1(req: SaeRiskV1Request, request_id: str) -> PredictionResponse:
    payload = req.model_dump(exclude={"include_explanation", "top_n_explanations"})
    res = ai_adapter.run_prediction(
        model_name="safety_signal",
        payload=payload,
        include_explanation=req.include_explanation,
        top_n=req.top_n_explanations,
    )
    return PredictionResponse(
        request_id=request_id,
        record_id=res["record_id"],
        model_name=res["model_name"],
        model_version=res["model_version"],
        prediction_type="SAE_RISK_V1",
        prediction_horizon_days=30,
        predicted_class=res["predicted_class"],
        predicted_probability=res["predicted_probability"],
        risk_score=res["risk_score"],
        risk_category=res["risk_category"],
        shap_available=res["shap_available"],
        explanation=res["explanation"],
        feature_contributions=[FeatureContribution(**c) for c in res["feature_contributions"]],
        disclaimer=SAE_DISCLAIMER,
        timestamp=res["timestamp"],
    )


def predict_trial_delay(req: TrialDelayRequest, request_id: str) -> PredictionResponse:
    payload = req.model_dump(exclude={"include_explanation", "top_n_explanations"})
    res = ai_adapter.run_prediction(
        model_name="trial_delay",
        payload=payload,
        include_explanation=req.include_explanation,
        top_n=req.top_n_explanations,
    )
    return PredictionResponse(
        request_id=request_id,
        record_id=res["record_id"],
        model_name=res["model_name"],
        model_version=res["model_version"],
        prediction_type="TRIAL_DELAY",
        predicted_class=res["predicted_class"],
        predicted_probability=res["predicted_probability"],
        risk_score=res["risk_score"],
        risk_category=res["risk_category"],
        shap_available=res["shap_available"],
        explanation=res["explanation"],
        feature_contributions=[FeatureContribution(**c) for c in res["feature_contributions"]],
        disclaimer=TRIAL_DISCLAIMER,
        timestamp=res["timestamp"],
    )


def predict_recruitment(req: RecruitmentShortfallRequest, request_id: str) -> PredictionResponse:
    payload = req.model_dump(exclude={"include_explanation", "top_n_explanations"})
    res = ai_adapter.run_prediction(
        model_name="recruitment_shortfall",
        payload=payload,
        include_explanation=req.include_explanation,
        top_n=req.top_n_explanations,
    )
    return PredictionResponse(
        request_id=request_id,
        record_id=res["record_id"],
        model_name=res["model_name"],
        model_version=res["model_version"],
        prediction_type="RECRUITMENT_SHORTFALL",
        predicted_class=res["predicted_class"],
        predicted_probability=res["predicted_probability"],
        risk_score=res["risk_score"],
        risk_category=res["risk_category"],
        shap_available=res["shap_available"],
        explanation=res["explanation"],
        feature_contributions=[FeatureContribution(**c) for c in res["feature_contributions"]],
        disclaimer=TRIAL_DISCLAIMER,
        timestamp=res["timestamp"],
    )


def explain_with_shap(req: ShapExplainRequest, request_id: str) -> ShapExplainResponse:
    features = dict(req.features)
    features["record_id"] = req.record_id
    record_id, version, explanation, contributions = ai_adapter.run_shap_explanation(
        model_name=req.model_name.value,
        payload=features,
        top_n=req.top_n,
    )
    return ShapExplainResponse(
        request_id=request_id,
        record_id=record_id,
        model_name=req.model_name.value,
        model_version=version,
        explanation=explanation,
        feature_contributions=[FeatureContribution(**c) for c in contributions],
        explanation_method="SHAP_EXPLAINER",
        disclaimer=SAE_DISCLAIMER,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
