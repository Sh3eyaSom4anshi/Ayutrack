"""AyuTrack AI Engine - Safety Signal Detection Module.

Evaluates participant baseline factors, adverse event history, and monitoring visit
compliance to predict high-risk Serious Adverse Events (SAEs) in upcoming monitoring window.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Union
import pandas as pd

from ai_engine.src.preprocessing.validator import validate_and_prepare_features
from ai_engine.src.prediction.loader import load_model_pipeline
from ai_engine.src.risk_scoring.scorer import calculate_risk_profile
from ai_engine.src.explainability.explainer import explain_record_shap


MODEL_NAME = "safety_signal"


def predict_safety_signal(
    patient_data: Union[Dict[str, Any], List[Dict[str, Any]], pd.DataFrame],
    include_explanation: bool = True,
    top_n_explanations: int = 3
) -> Union[Dict[str, Any], List[Dict[str, Any]]]:
    """Run Safety Signal Detection on single or multiple participant records.

    Args:
        patient_data: Input participant record dictionary, list of dicts, or pandas DataFrame.
            Expected features: age, medical_history_score, previous_adverse_events,
                              previous_serious_events, visit_missed_count,
                              days_since_last_visit, current_medication_risk.
        include_explanation: Whether to compute local SHAP feature explanations.
        top_n_explanations: Number of top driving features in the explanation.

    Returns:
        Structured prediction result dictionary (or list of dictionaries if batch input).
    """
    model = load_model_pipeline(MODEL_NAME)
    ordered_df, record_ids = validate_and_prepare_features(patient_data, MODEL_NAME)

    # Scikit-learn predictions
    predicted_classes = model.predict(ordered_df)
    predicted_probabilities = model.predict_proba(ordered_df)

    positive_class_idx = list(model.classes_).index(1) if hasattr(model, "classes_") else 1

    results: List[Dict[str, Any]] = []
    now_iso = datetime.now(timezone.utc).isoformat()

    for idx, record_id in enumerate(record_ids):
        prob = float(predicted_probabilities[idx, positive_class_idx])
        pred_cls = int(predicted_classes[idx])
        risk_profile = calculate_risk_profile(prob)

        explanation = []
        if include_explanation:
            explanation = explain_record_shap(
                model=model,
                model_name=MODEL_NAME,
                feature_df=ordered_df,
                record_index=idx,
                top_n=top_n_explanations
            )

        results.append({
            "record_id": record_id,
            "model_name": MODEL_NAME,
            "predicted_class": pred_cls,
            "predicted_probability": risk_profile["predicted_probability"],
            "risk_score": risk_profile["risk_score"],
            "risk_category": risk_profile["risk_category"],
            "explanation": explanation,
            "timestamp": now_iso
        })

    if isinstance(patient_data, dict):
        return results[0]
    return results


def predict_safety_signal_v3(
    patient_data: Union[Dict[str, Any], List[Dict[str, Any]], pd.DataFrame],
    include_explanation: bool = True,
    top_n_explanations: int = 5
) -> Union[Dict[str, Any], List[Dict[str, Any]]]:
    """Run Enhanced Exposure-Aware Safety Signal Detection (v3.0) on participant records.

    Uses prediction-time baseline factors plus treatment exposure, product category,
    formulation type, dose, route, duration, prior interruptions/modifications, and
    concomitant medication counts. Does NOT assign clinical causality.
    """
    v3_model_name = "safety_signal_v3"
    model = load_model_pipeline(v3_model_name)
    ordered_df, record_ids = validate_and_prepare_features(patient_data, v3_model_name)

    predicted_classes = model.predict(ordered_df)
    predicted_probabilities = model.predict_proba(ordered_df)
    positive_class_idx = list(model.classes_).index(1) if hasattr(model, "classes_") else 1

    results: List[Dict[str, Any]] = []
    now_iso = datetime.now(timezone.utc).isoformat()

    for idx, record_id in enumerate(record_ids):
        prob = float(predicted_probabilities[idx, positive_class_idx])
        pred_cls = int(predicted_classes[idx])
        risk_profile = calculate_risk_profile(prob)

        explanation = []
        if include_explanation:
            explanation = explain_record_shap(
                model=model,
                model_name=v3_model_name,
                feature_df=ordered_df,
                record_index=idx,
                top_n=top_n_explanations
            )

        results.append({
            "record_id": record_id,
            "model_name": v3_model_name,
            "predicted_class": pred_cls,
            "predicted_probability": risk_profile["predicted_probability"],
            "risk_score": risk_profile["risk_score"],
            "risk_category": risk_profile["risk_category"],
            "explanation": explanation,
            "disclaimer": "Statistical future SAE risk estimate for proactive monitoring only; not a medical diagnosis or causality determination.",
            "timestamp": now_iso
        })

    if isinstance(patient_data, dict):
        return results[0]
    return results

