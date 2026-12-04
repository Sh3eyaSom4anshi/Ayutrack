"""AyuTrack AI Engine - Explainable AI (SHAP) Module.

Generates local and global feature attribution explanations for AyuTrack models.
Supports both numeric pipelines and mixed numeric+categorical ColumnTransformer pipelines
(via float-matrix SHAP + Shapley-additive grouping back to original clinical features).
"""

from typing import Any, Dict, List
import numpy as np
import pandas as pd
import shap

from ai_engine.config.settings import (
    FEATURE_DESCRIPTIONS,
    SYNTHETIC_DATA_DIR,
    SYNTHETIC_V3_DATA_DIR,
    TRIAL_DELAY_FEATURES,
    RECRUITMENT_FEATURES,
    SAFETY_SIGNAL_FEATURES,
    SAFETY_SIGNAL_V3_FEATURES,
    SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES,
)


_EXPLAINER_CACHE: Dict[str, Any] = {}


def get_background_data(model_name: str, sample_size: int = 50) -> pd.DataFrame:
    """Load representative background dataset for SHAP permutation explainer."""
    if model_name in ["trial_delay", "recruitment_shortfall"]:
        trials_path = SYNTHETIC_DATA_DIR / "trials.csv"
        df = pd.read_csv(trials_path)
        features = TRIAL_DELAY_FEATURES if model_name == "trial_delay" else RECRUITMENT_FEATURES
        return df[features].dropna().sample(n=min(sample_size, len(df)), random_state=42)
    elif model_name == "safety_signal":
        patient_path = SYNTHETIC_DATA_DIR / "patient_risk.csv"
        df = pd.read_csv(patient_path)
        return df[SAFETY_SIGNAL_FEATURES].dropna().sample(n=min(sample_size, len(df)), random_state=42)
    elif model_name == "safety_signal_v3":
        v3_path = SYNTHETIC_V3_DATA_DIR / "patient_risk_v3.csv"
        df = pd.read_csv(v3_path, keep_default_na=True, low_memory=False)
        return df[SAFETY_SIGNAL_V3_FEATURES].sample(n=min(sample_size, len(df)), random_state=42)
    else:
        raise ValueError(f"Unknown model_name '{model_name}' for background data.")


def get_or_create_explainer(model: Any, model_name: str) -> shap.Explainer:
    """Retrieve cached explainer or initialize a new SHAP Explainer."""
    if model_name not in _EXPLAINER_CACHE:
        background_df = get_background_data(model_name)
        if model_name == "safety_signal_v3" and hasattr(model, "named_steps") and "preprocessor" in model.named_steps:
            preproc = model.named_steps["preprocessor"]
            estimator = model.named_steps["model"]
            bg_proc = preproc.transform(background_df)
            explainer = shap.Explainer(estimator.predict_proba, bg_proc, seed=42)
        else:
            explainer = shap.Explainer(model.predict_proba, background_df, seed=42)
        _EXPLAINER_CACHE[model_name] = explainer
    return _EXPLAINER_CACHE[model_name]


def _extract_raw_shap_1d(model: Any, model_name: str, sample_row: pd.DataFrame) -> np.ndarray:
    """Compute positive-class SHAP values mapped to raw input columns."""
    explainer = get_or_create_explainer(model, model_name)
    feature_names = list(sample_row.columns)

    if model_name == "safety_signal_v3" and hasattr(model, "named_steps") and "preprocessor" in model.named_steps:
        preproc = model.named_steps["preprocessor"]
        estimator = model.named_steps["model"]
        row_proc = preproc.transform(sample_row)
        proc_names = list(preproc.get_feature_names_out())
        shap_obj = explainer(row_proc)
        values = shap_obj.values
        pos_idx = list(estimator.classes_).index(1) if hasattr(estimator, "classes_") else 1
        proc_shap = values[0, :, pos_idx] if values.ndim == 3 else values[0, :]

        # Aggregate one-hot/numeric transformed SHAP values back to raw feature names
        raw_shap = np.zeros(len(feature_names), dtype=float)
        for j, proc_name in enumerate(proc_names):
            if proc_name.startswith("num__"):
                raw_feat = proc_name[len("num__"):]
                if raw_feat in feature_names:
                    raw_shap[feature_names.index(raw_feat)] += proc_shap[j]
            elif proc_name.startswith("cat__"):
                matched_cat = next(
                    (c for c in SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES if proc_name.startswith(f"cat__{c}_")),
                    None
                )
                if matched_cat and matched_cat in feature_names:
                    raw_shap[feature_names.index(matched_cat)] += proc_shap[j]
        return raw_shap

    shap_obj = explainer(sample_row)
    values = shap_obj.values
    positive_class_idx = list(model.classes_).index(1) if hasattr(model, "classes_") else 1
    if values.ndim == 3:
        return values[0, :, positive_class_idx]
    elif values.ndim == 2:
        return values[0, :]
    raise ValueError(f"Unexpected SHAP values shape: {values.shape}")


def explain_record_shap(
    model: Any,
    model_name: str,
    feature_df: pd.DataFrame,
    record_index: int = 0,
    top_n: int = 3
) -> List[str]:
    """Generate human-readable explanations for a specific record."""
    sample_row = feature_df.iloc[[record_index]]
    record_shap = _extract_raw_shap_1d(model, model_name, sample_row)
    feature_names = list(feature_df.columns)

    ranked_indices = np.argsort(np.abs(record_shap))[::-1]
    messages: List[str] = []

    for idx in ranked_indices[:top_n]:
        feat = feature_names[idx]
        val = record_shap[idx]
        friendly_name = FEATURE_DESCRIPTIONS.get(feat, feat)

        if val > 0.005:
            messages.append(
                f"{friendly_name} pushed the prediction towards a higher predicted risk."
            )
        elif val < -0.005:
            messages.append(
                f"{friendly_name} pushed the prediction towards a lower predicted risk."
            )
        else:
            messages.append(
                f"{friendly_name} had minimal influence on this prediction."
            )

    return messages
