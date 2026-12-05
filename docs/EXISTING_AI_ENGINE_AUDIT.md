# Existing AI Engine Audit (`ai_engine/`)

**Audit Date**: December 5, 2026  
**Repository**: `Ayutrack`  
**Scope**: Complete factual audit of `ai_engine/` source files, trained model artifacts, synthetic datasets, evaluation outputs, and limitations prior to building the new `backend/spring-boot/` and `ai_service/` architecture from scratch.

> **Preservation Notice**: No existing files inside `ai_engine/` or `expert_validation/` were deleted, retrained, or overwritten. All synthetic dataset files in `ai_engine/data/synthetic/` and `ai_engine/data/synthetic_v3/` match the provided `data_(2).zip` archive byte-for-byte.

---

## 1. AI Component Audit Table

| AI Component | Existing File | Model / Library | Input Requirements | Output Format | Current Status |
|---|---|---|---|---|---|
| **Model Loader & Cache** | `ai_engine/src/prediction/loader.py` | `joblib`, `scikit-learn==1.9.1` | `model_name` in `{"trial_delay", "recruitment_shortfall", "safety_signal", "safety_signal_v3"}`; loads `.pkl` from `ai_engine/models/` | Cached scikit-learn `Pipeline` implementing `.predict()` and `.predict_proba()` | **Implemented & Verified** (lazy load + `_MODEL_CACHE`) |
| **Input Validation & Feature Preparation** | `ai_engine/src/preprocessing/validator.py` | `pandas`, `numpy`, bounds from `ai_engine/config/settings.py` | `dict`, `list[dict]`, or `pd.DataFrame`; enforces exact feature presence, ordering, types, nullable rules (`actual_dose`, `formulation_type`, `administration_route`, `frequency` for v3), and `FEATURE_VALIDATION_BOUNDS` | `(ordered_df, record_ids)` tuple; raises `InputValidationError` on violations | **Implemented & Verified** (`participant_id` prioritized before `trial_id`) |
| **Risk Scoring & Tiering** | `ai_engine/src/risk_scoring/scorer.py` | `numpy`, `pandas` | Predicted probability `[0.0, 1.0]` | `{"predicted_probability": float, "risk_score": 0..100, "risk_category": "Low" \| "Medium" \| "High"}` (`<40`, `40–<70`, `>=70`) | **Implemented & Verified** (heuristic prototype thresholds, not clinically calibrated) |
| **Patient Future 30-Day SAE Risk (v3)** | `ai_engine/src/prediction/safety_signal.py` (`predict_safety_signal_v3`), `ai_engine/models/safety_signal_v3_model.pkl` | `ColumnTransformer` (`SimpleImputer`+`StandardScaler` / `SimpleImputer`+`OneHotEncoder`) + `LogisticRegression(C=0.05, class_weight="balanced")` (`scikit-learn==1.9.1`) | **18 features** (`<= prediction_date`): 14 numeric (`age`, `medical_history_score`, `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `current_medication_risk`, `is_exposed_at_pred_date`, `actual_dose` [nullable], `exposure_duration_days`, `prior_dose_modification`, `prior_treatment_interruption`, `concomitant_medication_count`, `is_control_or_placebo`) + 4 categorical (`product_category`, `formulation_type` [nullable], `administration_route` [nullable], `frequency` [nullable]) | `dict` (or `list[dict]`): `record_id`, `model_name`, `predicted_class`, `predicted_probability`, `risk_score`, `risk_category`, `explanation` (list of top-N strings), `disclaimer`, `timestamp` | **Implemented & Verified** (Time-aware disjoint test N=7,926: ROC-AUC `0.6704`, PR-AUC `0.1370`, Recall `0.6685`, Precision `0.1050`, F1 `0.1815`, Brier `0.2347`) |
| **Patient SAE Risk (v1 Legacy)** | `ai_engine/src/prediction/safety_signal.py` (`predict_safety_signal`), `ai_engine/models/safety_signal_model.pkl` | `SimpleImputer(median)` + `StandardScaler` + `LogisticRegression(C=0.01, class_weight="balanced")` | **7 numeric features**: `age`, `medical_history_score`, `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `current_medication_risk` | `dict` (or `list[dict]`): `record_id`, `model_name`, `predicted_class`, `predicted_probability`, `risk_score`, `risk_category`, `explanation`, `timestamp` | **Implemented & Verified** (Legacy 7-feature fallback; ROC-AUC `0.5858` on v2.1, `0.6189` on v3 test split) |
| **Trial Delay Prediction** | `ai_engine/src/prediction/trial_delay.py` (`predict_trial_delay`), `ai_engine/models/trial_delay_model.pkl` | `SimpleImputer(median)` + `GradientBoostingClassifier(min_samples_split=10, random_state=42)` | **6 numeric features**: `recruitment_rate`, `number_of_sites`, `mean_site_activation_delay`, `protocol_deviations`, `visit_completion_rate`, `overdue_visits` | `dict` (or `list[dict]`): `record_id`, `model_name`, `predicted_class`, `predicted_probability`, `risk_score`, `risk_category`, `explanation`, `timestamp` | **Implemented (Wrapper Works) / Partial (Model Shift)**: `.pkl` trained on v1 (`F1=0.9627`) suffers threshold shift on v2.1 (`Recall=0.0333`, `F1=0.0645`, `ROC-AUC=0.8464`) |
| **Recruitment Shortfall Prediction** | `ai_engine/src/prediction/recruitment.py` (`predict_recruitment_shortfall`), `ai_engine/models/recruitment_shortfall_model.pkl` | `SimpleImputer(median)` + `GradientBoostingClassifier(learning_rate=0.05, max_depth=1, n_estimators=200, random_state=42)` | **3 numeric features**: `recruitment_rate`, `number_of_sites`, `mean_site_activation_delay` | `dict` (or `list[dict]`): `record_id`, `model_name`, `predicted_class`, `predicted_probability`, `risk_score`, `risk_category`, `explanation`, `timestamp` | **Implemented (Wrapper Works) / Partial (Model Shift)**: `.pkl` trained on v1 (`F1=0.9463`) suffers threshold shift on v2.1 (`Recall=0.0190`, `F1=0.0374`, `ROC-AUC=0.7642`) |
| **SHAP Explainability** | `ai_engine/src/explainability/explainer.py` (`explain_record_shap`, `_extract_raw_shap_1d`) | `shap==0.54.1` (`shap.Explainer` on `predict_proba` with 50-row CSV background sample) | Loaded model pipeline, `model_name`, ordered feature `DataFrame`, `record_index`, `top_n` | `List[str]` of human-readable direction statements; raw SHAP 1D vector available via `_extract_raw_shap_1d` | **Implemented** across all 4 models; **Env Note**: `shap` package is listed in `ai_engine/requirements.txt` (`0.54.1`) but not yet installed in the host Python 3.14 interpreter — must be verified/installed in `ai_service` venv |
| **Operational Digital Twin & What-If** | `ai_engine/src/digital_twin/twin_engine.py` (`DigitalTwinEngine`) | `pandas`, `numpy` | `trial_id` (plus `recruitment_boost_pct`, `overdue_reduction_pct`, `add_tier1_sites` for What-If) | Trial composite `health_score` (0–100), `health_tier`, `summary_kpis`, `sites` breakdown, 6 S-curve `historical_snapshots` (Days 30–180), or `baseline` vs `simulated` comparison | **Implemented & CSV-Backed**: Reads `ai_engine/data/synthetic/*.csv` by default; can also be fed live operational KPIs via adapter |
| **Federated Learning Simulation** | `ai_engine/src/federated/simulation.py` (`FederatedSimulationServer`, `SiteClient`) | `scikit-learn` (`SGDClassifier` with `partial_fit`, balanced sample weights, `StandardScaler`); `flwr==1.42.0` in requirements (not used by `simulation.py`) | `client_site_ids` (default `SITE_001`–`SITE_005`), `num_rounds` (default `5`), reads `patient_risk.csv` | JSON experiment summary comparing centralized pooled SGD (`ROC-AUC=0.5561`) vs 5-round FedAvg (`ROC-AUC=0.5536`, `Recall=0.5584`, `F1=0.1062`), saved to `ai_engine/results/federated_experiment_results.json` | **Demo / Simulation Only**: Single-process local FedAvg simulation on 7-feature synthetic data; not distributed multi-node FL and no differential privacy/SMPC |
| **Synthetic Data & Validators** | `ai_engine/src/data_generation/` (`multi_site_generator.py`, `clinical_v3_generator.py`, `validator.py`, `validator_v3.py`) | `pandas`, `numpy`, `openpyxl` | Generates/validates v2.1 (`synthetic/`) and v3.0 (`synthetic_v3/`) CSVs | 16 v3 CSVs + 8 v2.1 CSVs + manifest/validation JSONs | **Implemented & Preserved** |
| **Legacy AI API & SQLite Script (To Be Replaced)** | `ai_engine/api/main.py`, `ai_engine/src/database/db_service.py`, `ai_engine/config/schema.sql` | `fastapi`, `sqlalchemy`, `sqlite3` | Legacy prototype routes without auth/RBAC | Unauthenticated JSON & SQLite fallback | **Legacy Prototype Only**: Preserved untouched in `ai_engine/`, replaced from scratch by `ai_service/` + `backend/spring-boot/` + MySQL 8 |

---

## 2. Saved Model Artifacts & Feature Contracts

### 2.1 `ai_engine/models/`
1. `safety_signal_v3_model.pkl` — Primary patient future 30-day SAE risk pipeline (18 features, mixed numeric + categorical `ColumnTransformer` + balanced `LogisticRegression`).
2. `safety_signal_model.pkl` — Legacy patient SAE risk pipeline (7 numeric features + `SimpleImputer` + `StandardScaler` + balanced `LogisticRegression`).
3. `trial_delay_model.pkl` — Trial delay classifier (6 numeric features + `SimpleImputer` + `GradientBoostingClassifier`).
4. `recruitment_shortfall_model.pkl` — Recruitment shortfall classifier (3 numeric features + `SimpleImputer` + `GradientBoostingClassifier`).

### 2.2 Exact Feature Order & Missing-Value Rules
- **`trial_delay` (6 numeric, no nulls permitted)**:
  1. `recruitment_rate` `[0.0, 1.0]`
  2. `number_of_sites` `[1, 100]`
  3. `mean_site_activation_delay` `[0.0, 365.0]`
  4. `protocol_deviations` `[0, 1000]`
  5. `visit_completion_rate` `[0.0, 1.0]`
  6. `overdue_visits` `[0, 100000]`
- **`recruitment_shortfall` (3 numeric, no nulls permitted)**:
  1. `recruitment_rate` `[0.0, 1.0]`
  2. `number_of_sites` `[1, 100]`
  3. `mean_site_activation_delay` `[0.0, 365.0]`
- **`safety_signal` (7 numeric, no nulls permitted)**:
  1. `age` `[0, 120]`
  2. `medical_history_score` `[0, 50]`
  3. `previous_adverse_events` `[0, 500]`
  4. `previous_serious_events` `[0, 100]`
  5. `visit_missed_count` `[0, 50]`
  6. `days_since_last_visit` `[0, 3650]`
  7. `current_medication_risk` `[0, 1]`
- **`safety_signal_v3` (18 features: 14 numeric + 4 categorical)**:
  - Mandatory numeric (no nulls): `age`, `medical_history_score`, `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `current_medication_risk`, `is_exposed_at_pred_date` `[0,1]`, `exposure_duration_days` `[0,3650]`, `prior_dose_modification` `[0,1]`, `prior_treatment_interruption` `[0,1]`, `concomitant_medication_count` `[0,50]`, `is_control_or_placebo` `[0,1]`.
  - Nullable numeric (imputed by median in pipeline): `actual_dose` `[0.0, 100000.0]`.
  - Mandatory categorical: `product_category` (`Classical_Ayurvedic`, `Standardized_Herbal_Extract`, `Herbo_Mineral`, `Comparator`, `Placebo`, `Unexposed`).
  - Nullable categorical (imputed with `"Missing_Or_None"` + `OneHotEncoder(handle_unknown="ignore")`): `formulation_type`, `administration_route`, `frequency`.

---

## 3. Synthetic Datasets Inventory (`ai_engine/data/` & `data_(2).zip`)

All files in `ai_engine/data/synthetic/` (v2.1) and `ai_engine/data/synthetic_v3/` (v3.0) match `data_(2).zip`:
- `trials.csv`: 300 synthetic trials
- `research_sites.csv`: 15 persistent research sites (`SITE_001`–`SITE_015`)
- `trial_sites.csv`: 1,371 trial-site mappings
- `participants.csv`: 63,358 participants
- `visits.csv`: 113,451 monitoring visits
- `investigational_products.csv`: 10 synthetic Ayurveda/comparator/placebo products
- `formulation_ingredients.csv`: 20 multi-ingredient records
- `treatment_arms.csv`: 600 treatment arms (2 per trial)
- `patient_treatment_exposure.csv`: 48,429 exposure records
- `concomitant_medications.csv`: 32,954 concomitant medication records
- `adverse_events_v3.csv`: 46,117 adverse event records (and v2.1 `safety_events.csv`)
- `causality_assessments.csv`: 46,117 simulated causality assessment records
- `patient_risk_v3.csv` (40,438 rows) & `patient_risk.csv` (40,438 rows)

---

## 4. Known Limitations & Gaps Identified

1. **Trial-Level Model Shift**: `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` were trained on v1 data and show low recall (`0.0333` and `0.0190`) on v2.1 trials. They still load and run deterministically, so FastAPI will expose them accurately with documented caveats rather than hiding or fabricating results.
2. **Low Precision on Balanced SAE v3**: At 6.89% positive prevalence, `safety_signal_v3` acts as a high-recall triage score (`66.85%` recall, `10.50%` precision) and must never replace investigator causality assessment.
3. **SHAP Dependency in Host Python 3.14**: `shap==0.54.1` is listed in `ai_engine/requirements.txt` but not currently installed in `C:\Users\Vaishnavi\AppData\Local\Python\bin\python.exe` (Python 3.14.2). Installing `shap` (or falling back safely with an explicit unavailable/error status if `shap` cannot be imported) must be tested directly during FastAPI setup.
4. **CSV-Coupled Operational Endpoints**: `DigitalTwinEngine` and `FederatedSimulationServer` read from `ai_engine/data/synthetic/*.csv`. In our target architecture, Spring Boot owns MySQL clinical writes, while `ai_service` exposes Digital Twin (both live-data computation from Spring Boot/MySQL KPIs and synthetic trial inspection) and Federated Learning simulation without duplicating clinical source-of-truth writes.
5. **Academic Prototype Disclaimer**: All data, thresholds (`<40`, `40–<70`, `>=70`), and causality labels are synthetic and not clinically validated or regulatory/GCP certified.
