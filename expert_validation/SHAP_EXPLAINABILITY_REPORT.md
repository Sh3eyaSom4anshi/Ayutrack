# AyuTrack / AIIA CTMS — SHAP Explainability Report (v3.0)

## 1. Implementation Architecture
- **Module**: `ai_engine/src/explainability/explainer.py`
- **Challenge Solved for Mixed Pipelines**: The v3 SAE pipeline uses a `ColumnTransformer` with numeric scaling (`StandardScaler`) and categorical `OneHotEncoder`. Passing raw string categoricals directly to `shap.Explainer(..., bg_df)` fails with `TypeError: unsupported operand type(s) for -: 'str' and 'str'` inside SHAP's `Independent` masker.
- **Pipeline-Consistent Solution**:
  1. Inputs and 50 training background rows are transformed through the exact fitted `preprocessor` into a pure `float64` matrix.
  2. `shap.Explainer(estimator.predict_proba, bg_proc, seed=42)` computes positive-class probability attributions.
  3. One-hot dummy SHAP values (`cat__<feature>_<level>`) are summed back to the original clinical feature names using Shapley additivity.

---

## 2. Measured Global SHAP Feature Importance (`safety_signal_v3_model.pkl`, N = 100 test sample)

Saved in `ai_engine/results/xai/safety_signal_v3_shap_importance.csv`:

| Rank | Clinical Feature | Mean Absolute SHAP | Feature Group |
|---|---|---|---|
| 1 | `exposure_duration_days` | `0.10424` | Treatment Exposure |
| 2 | `current_medication_risk` | `0.02646` | Baseline Medication Risk |
| 3 | `concomitant_medication_count` | `0.02379` | Concomitant Therapy |
| 4 | `age` | `0.01593` | Demographics |
| 5 | `visit_missed_count` | `0.01512` | Visit Adherence |
| 6 | `is_exposed_at_pred_date` | `0.01478` | Treatment Exposure |
| 7 | `medical_history_score` | `0.01339` | Baseline Comorbidity |
| 8 | `days_since_last_visit` | `0.01254` | Visit Adherence |
| 9 | `actual_dose` | `0.01214` | Treatment Exposure |
| 10 | `formulation_type` | `0.01121` | Product / Formulation |
| 11 | `product_category` | `0.00829` | Product / Formulation |
| 12 | `previous_adverse_events` | `0.00733` | Safety History |
| 13 | `is_control_or_placebo` | `0.00520` | Trial Arm |
| 14 | `previous_serious_events` | `0.00365` | Safety History |
| 15 | `administration_route` | `0.00230` | Treatment Exposure |
| 16 | `prior_dose_modification` | `0.00034` | Treatment Exposure |
| 17 | `prior_treatment_interruption` | `0.00034` | Treatment Exposure |
| 18 | `frequency` | `0.00002` | Treatment Exposure (constant `"BID"` when exposed) |

---

## 3. Interpretation Rules & Non-Causal Disclaimer
- Values $> +0.005$ report: `"[Feature] pushed the prediction towards a higher predicted risk."`
- Values $< -0.005$ report: `"[Feature] pushed the prediction towards a lower predicted risk."`
- **Important**: SHAP explains *how the statistical model weighted inputs relative to background*; it **does not prove clinical causality or adverse drug reactions**.
