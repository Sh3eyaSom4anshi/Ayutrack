"""AyuTrack AI Engine - Model Evaluation Module.

Computes comprehensive classification metrics (Accuracy, Precision, Recall,
F1 Score, ROC-AUC, PR-AUC, Confusion Matrix) across AyuTrack models.
"""

from typing import Any, Dict, Optional, Union
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    classification_report
)


def evaluate_classifier(
    y_true: Union[np.ndarray, pd.Series, list],
    y_pred: Union[np.ndarray, pd.Series, list],
    y_prob: Optional[Union[np.ndarray, pd.Series, list]] = None
) -> Dict[str, Any]:
    """Calculate multi-dimensional classification metrics suitable for clinical trial ML.

    Args:
        y_true: Ground truth binary labels (0 or 1).
        y_pred: Model predicted binary labels.
        y_prob: Predicted probability for positive class (1).

    Returns:
        Dictionary of formatted evaluation metrics.
    """
    y_true_arr = np.asarray(y_true)
    y_pred_arr = np.asarray(y_pred)

    metrics: Dict[str, Any] = {
        "accuracy": round(float(accuracy_score(y_true_arr, y_pred_arr)), 4),
        "precision": round(float(precision_score(y_true_arr, y_pred_arr, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true_arr, y_pred_arr, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true_arr, y_pred_arr, zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_true_arr, y_pred_arr).tolist(),
    }

    if y_prob is not None:
        y_prob_arr = np.asarray(y_prob)
        try:
            metrics["roc_auc"] = round(float(roc_auc_score(y_true_arr, y_prob_arr)), 4)
        except Exception:
            metrics["roc_auc"] = None

        try:
            metrics["pr_auc"] = round(float(average_precision_score(y_true_arr, y_prob_arr)), 4)
        except Exception:
            metrics["pr_auc"] = None

    return metrics
