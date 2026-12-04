# AyuTrack / AIIA CTMS — Patient Future SAE Risk Model Audit

**Model Artifact**: `ai_engine/models/safety_signal_v3_model.pkl`  
**Inference Entrypoint**: `ai_engine.src.prediction.predict_safety_signal_v3`  
**API Endpoint**: `POST /api/v1/predict/safety-signal-v3`

---

## 1. Prediction Target & Horizon Verification
- **Target**: `future_sae` (`1` if any Serious Adverse Event has `onset_date` strictly in `(prediction_date, snapshot_date]`, else `0`).
- **Prediction Horizon**: **30 days** (`prediction_date = snapshot_date - 30 days`, `outcome_window_end = snapshot_date`).
- **Disjoint Temporal Splitting**: Train (`<= 2026-10-16`, `N=32,512`, `6.50%` SAE) vs. Test (`> 2026-10-16`, `N=7,926`, `6.89%` SAE). Verified `0` participant overlap and `0` trial overlap across train and test sets.

---

## 2. Prediction-Time Feature Audit (18 Features)

| Feature | Type | Missing % in v3 | Included & Leak-Free? | Temporal Rule Verified |
|---|---|---|---|---|
| `age`, `medical_history_score`, `current_medication_risk` | Numeric | 0.0% | Yes | Baseline enrollment values |
| `previous_adverse_events`, `previous_serious_events` | Numeric | 0.0% | Yes | Filtered strictly `onset_date <= prediction_date` |
| `visit_missed_count`, `days_since_last_visit` | Numeric | 0.0% | Yes | Filtered strictly `planned_visit_date / actual_visit_date <= prediction_date` |
| `is_exposed_at_pred_date`, `exposure_duration_days`, `is_control_or_placebo` | Numeric | 0.0% | Yes | Filtered `treatment_start_date <= prediction_date`; duration capped at `prediction_date` |
| `actual_dose` | Numeric | 0.95% | Yes | Median-imputed inside `ColumnTransformer` |
| `prior_dose_modification`, `prior_treatment_interruption` | Numeric | 0.0% | Yes | Counted **only** if `interruption_date <= prediction_date` (tested in `test_v3_temporal_leakage_free_split_and_features`) |
| `concomitant_medication_count` | Numeric | 0.0% | Yes | Counted **only** if `start_date <= prediction_date` |
| `product_category` | Categorical | 0.0% | Yes | One-hot encoded (`handle_unknown="ignore"`) |
| `formulation_type`, `administration_route` | Categorical | 5.40% (`None`/unexposed) | Yes | Constant-imputed `"Missing_Or_None"` + one-hot encoded |
| `frequency` | Categorical | 5.40% (`None`/unexposed) | Yes (Low signal) | Constant `"BID"` when exposed (`Mean |SHAP| = 0.00002`); candidate for removal in v4 |

---

## 3. Leakage & Causality Separation Checks
- **No Target / Future AE Leakage**: Verified by `test_v3_temporal_leakage_free_split_and_features` in `ai_engine/tests/test_suite.py`.
- **No Future Exposure or Modification Leakage**: Confirmed `prior_treatment_interruption == 0` for all records whose `interruption_date > prediction_date`, and `exposure_duration_days <= (prediction_date - treatment_start_date)`.
- **Causality Isolation**: `causality_category` and all fields from `adverse_event_causality_assessments` are absent from `model.feature_names_in_`. The model never assigns or infers causality.

---

## 4. Risk Thresholds & SHAP Verification
- **Classification Threshold**: `0.50` default cutoff on `LogisticRegression(class_weight="balanced")` probability.
- **Risk Score & Heuristic Categories** (`ai_engine/src/risk_scoring/scorer.py`):
  - `risk_score = round(clip(prob, 0, 1) * 100, 2)`
  - `Low`: `< 40.0` | `Medium`: `40.0 <= score < 70.0` | `High`: `>= 70.0` (heuristic triage tiers, **not** clinically validated thresholds).
- **SHAP Correspondence**: `ai_engine/src/explainability/explainer.py` transforms inputs through the exact fitted `preprocessor` of `safety_signal_v3_model.pkl` and computes probability-space SHAP values via `estimator.predict_proba`, summing one-hot attributions back to the 18 input clinical features.
- **Bug Fixed**: Fixed `validator.py` `record_id` resolution order so participant-level predictions return `participant_id` instead of `trial_id`.
