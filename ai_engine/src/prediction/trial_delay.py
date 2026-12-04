"""AyuTrack AI Engine - Trial Delay Prediction Module.

Evaluates clinical trial operational metrics and predicts the likelihood of study delay.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Union
import pandas as pd

from ai_engine.src.preprocessing.validator import validate_and_prepare_features
from ai_engine.src.prediction.loader import load_model_pipeline
from ai_engine.src.risk_scoring.scorer import calculate_risk_profile
from ai_engine.src.explainability.explainer import explain_record_shap


MODEL_NAME = "trial_delay"


def predict_trial_delay(
    trial_data: Union[Dict[str, Any], List[Dict[str, Any]], pd.DataFrame],
    include_explanation: bool = True,
    top_n_explanations: int = 3
) -> Union[Dict[str, Any], List[Dict[str, Any]]]:
    """Run Trial Delay Prediction on single or multiple trial records.

    Args:
        trial_data: Input trial record dictionary, list of dicts, or pandas DataFrame.
            Expected features: recruitment_rate, number_of_sites, mean_site_activation_delay,
                              protocol_deviations, visit_completion_rate, overdue_visits.
        include_explanation: Whether to compute local SHAP feature explanations.
        top_n_explanations: Number of top driving features in the explanation.

    Returns:
        Structured prediction result dictionary (or list of dictionaries if batch input).
    """
    model = load_model_pipeline(MODEL_NAME)
    ordered_df, record_ids = validate_and_prepare_features(trial_data, MODEL_NAME)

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

    # Return dict if single record input, list if multiple
    if isinstance(trial_data, dict):
        return results[0]
    return results

