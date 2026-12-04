# AyuTrack / AIIA CTMS — Patient Safety Prediction Workflow

## 1. Temporal Window Design (Zero Future Leakage)

```
Enrollment         Treatment Start         Prediction Anchor (t_pred)         Snapshot / Window End
    │                    │                            │                                  │
────┼────────────────────┼────────────────────────────┼──────────────────────────────────┼───► Time
    │◄────────── Feature Lookback Window ────────────►│◄─── 30-Day Outcome Window ──────►│
    │           (Strictly <= t_pred)                  │   (Strictly (t_pred, t_snap])    │
```

- **Prediction Anchor (`prediction_date`)**: `snapshot_date - 30 days`.
- **Feature Lookback Window (`<= prediction_date`)**:
  - Baseline demographics & comorbidity (`age`, `medical_history_score`, `current_medication_risk`).
  - Historical adverse events & SAEs (`onset_date <= prediction_date`).
  - Historical monitoring visit adherence (`planned_visit_date <= prediction_date`).
  - Treatment exposure initiated `<= prediction_date` (`is_exposed_at_pred_date`, `product_category`, `formulation_type`, `actual_dose`, `administration_route`, `frequency`, `exposure_duration_days` bounded by `prediction_date`, `is_control_or_placebo`).
  - Dose modifications or interruptions occurring `<= prediction_date` (`prior_dose_modification`, `prior_treatment_interruption`).
  - Concomitant medications started `<= prediction_date` (`concomitant_medication_count`).
- **Strictly Excluded from Model Inputs**:
  - Future events (`onset_date > prediction_date`).
  - Exposures, dose modifications, or concomitant medications starting after `prediction_date`.
  - All `causality_assessments` (even prior ones, to keep statistical risk surveillance independent of investigator attribution).

---

## 2. Pipeline Execution Steps (`predict_safety_signal_v3`)
1. **Input Validation** (`ai_engine/src/preprocessing/validator.py`): Enforces exact 18-feature ordering, numeric type coercion, physical bounds checks, and rejects missing mandatory fields while permitting pipeline imputation on optional `actual_dose`, `formulation_type`, `administration_route`, and `frequency`.
2. **Preprocessing** (`ColumnTransformer`):
   - Numeric (14): `SimpleImputer(strategy="median")` $\to$ `StandardScaler()`.
   - Categorical (4): `SimpleImputer(strategy="constant", fill_value="Missing_Or_None")` $\to$ `OneHotEncoder(handle_unknown="ignore")`.
3. **Classification & Risk Scoring**: Balanced `LogisticRegression(C=0.05, class_weight="balanced")` outputs positive-class probability $\to$ scaled to `risk_score` (0–100) and heuristic `risk_category` (`Low <40`, `Medium 40–<70`, `High >=70`).
4. **SHAP Explanation**: Probability-space SHAP values aggregated back to original 18 features and rendered into human-readable statements alongside a mandatory non-clinical-diagnosis disclaimer.
