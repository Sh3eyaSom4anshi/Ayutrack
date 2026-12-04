"""AyuTrack AI Engine - Model Persistence & Pipeline Loader.

Safely loads and caches trained scikit-learn model pipelines.
"""

from pathlib import Path
from typing import Any, Dict
import joblib

from ai_engine.config.settings import (
    MODELS_DIR,
    TRIAL_DELAY_MODEL_NAME,
    RECRUITMENT_MODEL_NAME,
    SAFETY_SIGNAL_MODEL_NAME,
    SAFETY_SIGNAL_V3_MODEL_NAME,
)

_MODEL_CACHE: Dict[str, Any] = {}

MODEL_FILE_MAP = {
    "trial_delay": TRIAL_DELAY_MODEL_NAME,
    "recruitment_shortfall": RECRUITMENT_MODEL_NAME,
    "safety_signal": SAFETY_SIGNAL_MODEL_NAME,
    "safety_signal_v3": SAFETY_SIGNAL_V3_MODEL_NAME,
}


def load_model_pipeline(model_name: str) -> Any:
    """Load and cache a trained model pipeline by its identifier.

    Args:
        model_name: One of 'trial_delay', 'recruitment_shortfall', 'safety_signal', 'safety_signal_v3'.

    Returns:
        Loaded scikit-learn Pipeline object.

    Raises:
        FileNotFoundError: If the model file is missing from models directory.
        ValueError: If model_name is unrecognized or loaded object lacks predict_proba.
    """
    if model_name not in MODEL_FILE_MAP:
        raise ValueError(
            f"Unknown model_name '{model_name}'. Allowed: {list(MODEL_FILE_MAP.keys())}"
        )

    if model_name in _MODEL_CACHE:
        return _MODEL_CACHE[model_name]

    model_filename = MODEL_FILE_MAP[model_name]
    model_path = MODELS_DIR / model_filename

    if not model_path.exists():
        raise FileNotFoundError(
            f"Trained model file not found at: {model_path}. "
            "Please verify model training notebooks have executed and saved the artifact."
        )

    try:
        pipeline = joblib.load(model_path)
    except Exception as exc:
        raise RuntimeError(
            f"Failed to deserialize model pipeline from '{model_path}': {exc}"
        ) from exc

    if not hasattr(pipeline, "predict") or not hasattr(pipeline, "predict_proba"):
        raise ValueError(
            f"Loaded model '{model_name}' does not implement standard scikit-learn classifier interface."
        )

    _MODEL_CACHE[model_name] = pipeline
    return pipeline

