"""AyuTrack AI Engine - Risk Scoring & Stratification Module.

Provides consistent conversion of model prediction probabilities into
standardized risk scores and risk categories across all models.
"""

from typing import Dict, List, Union
import numpy as np
import pandas as pd

from ai_engine.config.settings import RISK_THRESHOLDS


def probability_to_risk_score(probability: Union[float, np.ndarray, pd.Series]) -> Union[float, np.ndarray]:
    """Convert model probability [0.0, 1.0] to scaled risk score [0.0, 100.0].

    Args:
        probability: Probability value between 0.0 and 1.0.

    Returns:
        Risk score rounded to two decimal places.
    """
    if isinstance(probability, (pd.Series, np.ndarray)):
        arr = np.asarray(probability, dtype=float)
        clipped = np.clip(arr, 0.0, 1.0)
        return np.round(clipped * 100.0, 2)

    val = float(probability)
    val = max(0.0, min(1.0, val))
    return round(val * 100.0, 2)


def score_to_risk_category(risk_score: Union[float, int]) -> str:
    """Categorize a risk score into Low, Medium, or High risk category.

    Thresholds:
        Low:    score < 40.0
        Medium: 40.0 <= score < 70.0
        High:   score >= 70.0

    Note:
        These thresholds are heuristic prototype categories for operational
        triaging in the CTMS and are NOT clinically validated diagnostic cutoffs.
    """
    low_cutoff = RISK_THRESHOLDS["low_cutoff"]
    medium_cutoff = RISK_THRESHOLDS["medium_cutoff"]

    if risk_score < low_cutoff:
        return "Low"
    elif risk_score < medium_cutoff:
        return "Medium"
    else:
        return "High"


def calculate_risk_profile(probability: float) -> Dict[str, Union[float, str]]:
    """Compute risk score and risk category for a single predicted probability.

    Returns:
        Dictionary with 'predicted_probability', 'risk_score', 'risk_category'.
    """
    prob = round(float(probability), 4)
    score = probability_to_risk_score(prob)
    category = score_to_risk_category(score)
    return {
        "predicted_probability": prob,
        "risk_score": score,
        "risk_category": category
    }

