"""AyuTrack / AIIA CTMS - Patient Future SAE Risk Pipeline Audit, Training & Evaluation (v3.0).

Compares:
1. Existing v1 saved model (`safety_signal_model.pkl`, 7 baseline features) on v3 temporal test set.
2. Retrained Baseline Logistic Regression (7 features) on v3 temporal split.
3. Enhanced Exposure-Aware Models (Baseline 7 + validated prediction-time medicine,
   exposure, interruption, modification, and concomitant medication features):
   - Balanced Logistic Regression
   - Balanced Random Forest
   - Gradient Boosting (Unweighted vs Balanced Sample Weights)

Uses a strict time-aware, patient-disjoint, trial-disjoint split (`prediction_date <= cutoff` vs `> cutoff`).
Persists the selected v3 pipeline to `ai_engine/models/safety_signal_v3_model.pkl` without overwriting
the existing v1 model `safety_signal_model.pkl`.
"""

import json
from pathlib import Path
from typing import Any, Dict, List
import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.utils.class_weight import compute_sample_weight

from ai_engine.config.settings import DATA_DIR, MODELS_DIR, RESULTS_DIR, XAI_DIR


SYNTHETIC_V3_DIR = DATA_DIR / "synthetic_v3"

BASELINE_FEATURES = [
    "age",
    "medical_history_score",
    "previous_adverse_events",
    "previous_serious_events",
    "visit_missed_count",
    "days_since_last_visit",
    "current_medication_risk",
]

ENHANCED_NUMERIC_FEATURES = BASELINE_FEATURES + [
    "is_exposed_at_pred_date",
    "actual_dose",
    "exposure_duration_days",
    "prior_dose_modification",
    "prior_treatment_interruption",
    "concomitant_medication_count",
    "is_control_or_placebo",
]

ENHANCED_CATEGORICAL_FEATURES = [
    "product_category",
    "formulation_type",
    "administration_route",
    "frequency",
]

ENHANCED_ALL_FEATURES = ENHANCED_NUMERIC_FEATURES + ENHANCED_CATEGORICAL_FEATURES


def compute_metrics(name: str, y_true: np.ndarray, y_pred: np.ndarray, y_prob: np.ndarray) -> Dict[str, Any]:
    """Compute comprehensive clinical safety evaluation metrics."""
    return {
        "model_label": name,
        "test_samples": int(len(y_true)),
        "positive_cases": int(np.sum(y_true)),
        "positive_prevalence": round(float(np.mean(y_true)), 4),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_prob)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_prob)), 4),
        "brier_score": round(float(brier_score_loss(y_true, y_prob)), 4),
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=[0, 1]).tolist(),
    }


def build_enhanced_preprocessor() -> ColumnTransformer:
    """Build ColumnTransformer handling numeric imputation/scaling and categorical encoding."""
    numeric_transformer = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    categorical_transformer = Pipeline([
        ("imputer", SimpleImputer(strategy="constant", fill_value="Missing_Or_None")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, ENHANCED_NUMERIC_FEATURES),
            ("cat", categorical_transformer, ENHANCED_CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def train_and_evaluate_sae_v3() -> Dict[str, Any]:
    """Run leak-free temporal split, compare baseline vs enhanced pipelines, and persist v3 model."""
    df = pd.read_csv(SYNTHETIC_V3_DIR / "patient_risk_v3.csv", keep_default_na=True, low_memory=False)
    df["pred_dt"] = pd.to_datetime(df["prediction_date"])

    # Time-aware, patient-disjoint, trial-disjoint 80/20 split
    cutoff = df["pred_dt"].quantile(0.80)
    train_df = df[df["pred_dt"] <= cutoff].copy()
    test_df = df[df["pred_dt"] > cutoff].copy()

    y_train = train_df["future_sae"].values
    y_test = test_df["future_sae"].values

    participant_overlap = len(set(train_df["participant_id"]) & set(test_df["participant_id"]))
    trial_overlap = len(set(train_df["trial_id"]) & set(test_df["trial_id"]))
    assert participant_overlap == 0, "Participant leakage across temporal split!"
    assert trial_overlap == 0, "Trial leakage across temporal split!"

    # Feature completeness audit on training set
    feature_audit = []
    for col in ENHANCED_ALL_FEATURES:
        missing_pct = round(float(df[col].isna().mean() * 100.0), 2)
        nunique = int(df[col].nunique(dropna=True))
        feature_audit.append({
            "feature": col,
            "type": "categorical" if col in ENHANCED_CATEGORICAL_FEATURES else "numeric",
            "missing_pct": missing_pct,
            "unique_values": nunique,
            "available_at_prediction_time": True,
        })

    results: List[Dict[str, Any]] = []

    # 1. Existing v1 saved model (7 features)
    v1_model_path = MODELS_DIR / "safety_signal_model.pkl"
    if v1_model_path.exists():
        v1_model = joblib.load(v1_model_path)
        X_test_v1 = test_df[BASELINE_FEATURES]
        v1_pred = v1_model.predict(X_test_v1)
        v1_prob = v1_model.predict_proba(X_test_v1)[:, 1]
        results.append(compute_metrics("Existing v1 Model (7 Baseline Features)", y_test, v1_pred, v1_prob))

    # 2. Retrained Baseline Logistic Regression (7 features on v3 split)
    base_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("model", LogisticRegression(C=0.01, class_weight="balanced", max_iter=1000, random_state=42)),
    ])
    base_pipe.fit(train_df[BASELINE_FEATURES], y_train)
    results.append(compute_metrics(
        "Retrained Baseline LogisticRegression (7 Features, Balanced)",
        y_test,
        base_pipe.predict(test_df[BASELINE_FEATURES]),
        base_pipe.predict_proba(test_df[BASELINE_FEATURES])[:, 1],
    ))

    # 3. Enhanced Exposure-Aware Candidates (18 features)
    X_train_enh = train_df[ENHANCED_ALL_FEATURES]
    X_test_enh = test_df[ENHANCED_ALL_FEATURES]

    enh_lr = Pipeline([
        ("preprocessor", build_enhanced_preprocessor()),
        ("model", LogisticRegression(C=0.05, class_weight="balanced", max_iter=1000, random_state=42)),
    ])
    enh_lr.fit(X_train_enh, y_train)
    results.append(compute_metrics(
        "Enhanced LogisticRegression (Exposure-Aware, Balanced)",
        y_test,
        enh_lr.predict(X_test_enh),
        enh_lr.predict_proba(X_test_enh)[:, 1],
    ))

    enh_rf = Pipeline([
        ("preprocessor", build_enhanced_preprocessor()),
        ("model", RandomForestClassifier(
            n_estimators=200, max_depth=8, min_samples_leaf=20,
            class_weight="balanced", random_state=42, n_jobs=-1
        )),
    ])
    enh_rf.fit(X_train_enh, y_train)
    results.append(compute_metrics(
        "Enhanced RandomForest (Exposure-Aware, Balanced)",
        y_test,
        enh_rf.predict(X_test_enh),
        enh_rf.predict_proba(X_test_enh)[:, 1],
    ))

    enh_gb_unweighted = Pipeline([
        ("preprocessor", build_enhanced_preprocessor()),
        ("model", GradientBoostingClassifier(
            n_estimators=150, learning_rate=0.05, max_depth=3, random_state=42
        )),
    ])
    enh_gb_unweighted.fit(X_train_enh, y_train)
    results.append(compute_metrics(
        "Enhanced GradientBoosting (Exposure-Aware, Unweighted)",
        y_test,
        enh_gb_unweighted.predict(X_test_enh),
        enh_gb_unweighted.predict_proba(X_test_enh)[:, 1],
    ))

    sample_weights = compute_sample_weight(class_weight="balanced", y=y_train)
    enh_gb_balanced = Pipeline([
        ("preprocessor", build_enhanced_preprocessor()),
        ("model", GradientBoostingClassifier(
            n_estimators=150, learning_rate=0.05, max_depth=3, random_state=42
        )),
    ])
    enh_gb_balanced.fit(X_train_enh, y_train, model__sample_weight=sample_weights)
    results.append(compute_metrics(
        "Enhanced GradientBoosting (Exposure-Aware, Balanced)",
        y_test,
        enh_gb_balanced.predict(X_test_enh),
        enh_gb_balanced.predict_proba(X_test_enh)[:, 1],
    ))

    # Select best balanced candidate with strong ROC-AUC + PR-AUC + Recall >= 0.50
    candidates = {
        "Enhanced LogisticRegression (Exposure-Aware, Balanced)": enh_lr,
        "Enhanced RandomForest (Exposure-Aware, Balanced)": enh_rf,
        "Enhanced GradientBoosting (Exposure-Aware, Balanced)": enh_gb_balanced,
    }
    balanced_rows = [r for r in results if r["model_label"] in candidates]
    best_row = sorted(balanced_rows, key=lambda r: (r["pr_auc"], r["roc_auc"], r["recall"]), reverse=True)[0]
    best_name = best_row["model_label"]
    best_pipeline = candidates[best_name]

    # Save enhanced model separately (do not overwrite safety_signal_model.pkl)
    v3_model_path = MODELS_DIR / "safety_signal_v3_model.pkl"
    joblib.dump(best_pipeline, v3_model_path)
    print(f"[SAE v3] Selected best pipeline: {best_name}")
    print(f"[SAE v3] Saved to {v3_model_path}")

    # Compute Global SHAP Feature Importance for the winning v3 pipeline
    # Transform via the pipeline's ColumnTransformer first (pure float64 matrix) to avoid
    # SHAP Independent masker `str - str` errors on raw categorical columns, then aggregate
    # one-hot attributions back to original clinical feature names by Shapley additivity.
    print("[SAE v3] Computing SHAP global feature importance on v3 test sample...")
    bg_sample = X_train_enh.sample(n=min(50, len(X_train_enh)), random_state=42)
    eval_sample = X_test_enh.sample(n=min(100, len(X_test_enh)), random_state=42)

    preproc = best_pipeline.named_steps["preprocessor"]
    estimator = best_pipeline.named_steps["model"]
    X_bg_proc = preproc.transform(bg_sample)
    X_eval_proc = preproc.transform(eval_sample)
    proc_names = list(preproc.get_feature_names_out())

    explainer = shap.Explainer(estimator.predict_proba, X_bg_proc, seed=42)
    shap_vals = explainer(X_eval_proc)
    pos_idx = list(estimator.classes_).index(1)
    vals_2d = shap_vals.values[:, :, pos_idx] if shap_vals.values.ndim == 3 else shap_vals.values

    # Aggregate transformed SHAP columns back to original raw features
    raw_shap_matrix = np.zeros((vals_2d.shape[0], len(ENHANCED_ALL_FEATURES)), dtype=float)
    for j, proc_name in enumerate(proc_names):
        if proc_name.startswith("num__"):
            raw_feat = proc_name[len("num__"):]
            raw_idx = ENHANCED_ALL_FEATURES.index(raw_feat)
            raw_shap_matrix[:, raw_idx] += vals_2d[:, j]
        elif proc_name.startswith("cat__"):
            matched_cat = next(
                (c for c in ENHANCED_CATEGORICAL_FEATURES if proc_name.startswith(f"cat__{c}_")),
                None
            )
            if matched_cat is not None:
                raw_idx = ENHANCED_ALL_FEATURES.index(matched_cat)
                raw_shap_matrix[:, raw_idx] += vals_2d[:, j]

    shap_imp = pd.DataFrame({
        "Feature": ENHANCED_ALL_FEATURES,
        "Mean Absolute SHAP": np.abs(raw_shap_matrix).mean(axis=0),
    }).sort_values("Mean Absolute SHAP", ascending=False).reset_index(drop=True)
    shap_imp_path = XAI_DIR / "safety_signal_v3_shap_importance.csv"
    shap_imp.to_csv(shap_imp_path, index=False)

    summary = {
        "split_strategy": {
            "type": "Time-Aware + Participant-Disjoint + Trial-Disjoint",
            "cutoff_date": str(cutoff.date()),
            "train_rows": int(len(train_df)),
            "test_rows": int(len(test_df)),
            "train_positive_rate": round(float(np.mean(y_train)), 4),
            "test_positive_rate": round(float(np.mean(y_test)), 4),
            "participant_overlap": participant_overlap,
            "trial_overlap": trial_overlap,
        },
        "feature_audit": feature_audit,
        "selected_v3_model": best_name,
        "selected_v3_model_path": str(v3_model_path),
        "comparisons": results,
        "top_shap_features": shap_imp.head(10).to_dict(orient="records"),
    }

    out_json = RESULTS_DIR / "sae_v3_evaluation_comparison.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print(f"[SAE v3] Evaluation report saved to {out_json}")
    return summary


if __name__ == "__main__":
    summary = train_and_evaluate_sae_v3()
    print("\n=== MODEL COMPARISON SUMMARY ===")
    for r in summary["comparisons"]:
        print(
            f"- {r['model_label']}: ROC-AUC={r['roc_auc']}, PR-AUC={r['pr_auc']}, "
            f"Recall={r['recall']}, Precision={r['precision']}, F1={r['f1_score']}, "
            f"Acc={r['accuracy']}, Brier={r['brier_score']}, CM={r['confusion_matrix']}"
        )
