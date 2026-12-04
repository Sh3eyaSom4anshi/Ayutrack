# AyuTrack / AIIA CTMS — Final Expert Readiness Report (v3.0)

**Date**: December 2, 2026  
**Scope**: Medicine & Treatment Exposure Enhancement + Adverse Event & Causality Separation + Leak-Free Patient SAE Pipeline + Complete Expert Validation Package

---

## 1. Files Inspected
- `ai_engine/config/schema.sql`, `ai_engine/config/seed_data.sql`, `ai_engine/config/settings.py`
- `ai_engine/api/main.py`, `ai_engine/demonstrate.py`
- `ai_engine/src/data_generation/multi_site_generator.py`, `ai_engine/src/data_generation/validator.py`
- `ai_engine/src/preprocessing/validator.py`, `ai_engine/src/prediction/safety_signal.py`, `ai_engine/src/prediction/loader.py`
- `ai_engine/src/explainability/explainer.py`, `ai_engine/src/digital_twin/twin_engine.py`, `ai_engine/src/federated/simulation.py`, `ai_engine/src/database/db_service.py`
- `ai_engine/notebooks/01_data_exploration.ipynb` through `05_explainable_ai.ipynb`
- `ai_engine/tests/test_suite.py` and all 13 pre-existing files in `expert_validation/`

## 2. Existing Implementation Preserved
- Original v1 synthetic backup (`ai_engine/data/synthetic_v1_backup/`), `generate_data.py`, `vailidate_data.py`
- Original v2.1 multi-site synthetic datasets (`ai_engine/data/synthetic/`)
- Original notebooks (`01`–`05`) and original saved pipelines (`trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`, `safety_signal_model.pkl`)
- All 13 pre-existing files inside `expert_validation/` (untouched; updated versions added cleanly)
- Backups of pre-v3 edited code stored in `ai_engine/backups/pre_v3/`

## 3. New Database Structures
- Created `ai_engine/config/schema_v3_clinical.sql` and extended `ai_engine/config/schema.sql` (v3.0.0, now 20 relational tables):
  - `investigational_products`
  - `formulation_ingredients`
  - `treatment_arms`
  - `patient_treatment_exposure`
  - `concomitant_medications`
  - Extended `adverse_events` (`investigational_product_exposure_id`, `event_description`, `end_date`, `seriousness`, `expectedness`, `action_taken`, `treatment_interruption`, `hospitalization_indicator`, `reporting_date`)
  - `adverse_event_causality_assessments` (separate table explicitly tagged `is_simulated_causality`)

## 4. New Synthetic Datasets (`ai_engine/data/synthetic_v3/`, Seed = 42)
- `investigational_products.csv` (10 products including `PROD_008` incomplete metadata)
- `formulation_ingredients.csv` (20 rows supporting polyherbal Ayurveda formulations)
- `treatment_arms.csv` (600 protocol arms)
- `patient_treatment_exposure.csv` (48,429 rows; includes unexposed, dose reductions, holds, discontinuations, 471 missing `actual_dose`, 366 `"Unknown"` routes)
- `concomitant_medications.csv` (32,954 rows; includes 316 missing medication names)
- `adverse_events_v3.csv` (46,117 rows)
- `causality_assessments.csv` (46,117 rows; includes 2,881 `"Not yet assessed"` and 2,187 `"Unassessable"`)
- `patient_risk_v3.csv` (40,438 rows, 26 columns; strict `<= prediction_date` feature window; `future_sae` rate `6.58%`)
- `data_quality_test_cases.csv` (8 quarantine test cases) + `dataset_manifest_v3.json` + `validation_report_v3.json`

## 5. ML Pipeline Changes
- Created `ai_engine/src/prediction/train_safety_v3.py`.
- Implemented strict time-aware, patient-disjoint, trial-disjoint 80/20 split (`cutoff = 2026-10-16`; `N_train = 32,512`, `N_test = 7,926`, 0 participant/trial overlap).
- Built `ColumnTransformer` preprocessing 14 numeric features (`SimpleImputer(median)` + `StandardScaler`) and 4 categorical features (`SimpleImputer('Missing_Or_None')` + `OneHotEncoder(handle_unknown='ignore')`).
- Saved selected pipeline to `ai_engine/models/safety_signal_v3_model.pkl` and added `predict_safety_signal_v3` without modifying `safety_signal_model.pkl`.

## 6. Model Evaluation Before and After (Measured on Held-Out Test Set, N = 7,926)
- **Existing v1 Model (`safety_signal_model.pkl`, 7 features)**: ROC-AUC `0.6189`, PR-AUC `0.1042`, Recall `0.6465`, Precision `0.0917`, F1 `0.1606`, Acc `0.5346`, Brier `0.2453`, CM `[[3884, 3496], [193, 353]]`.
- **Retrained Baseline LR (7 features, balanced)**: ROC-AUC `0.6206`, PR-AUC `0.1090`, Recall `0.6392`, Precision `0.0952`, F1 `0.1658`, Acc `0.5568`, Brier `0.2443`.
- **Selected Enhanced LR (`safety_signal_v3_model.pkl`, 18 features, balanced)**: ROC-AUC **`0.6704`** (+0.0515), PR-AUC **`0.1370`** (+0.0328), Recall **`0.6685`** (+0.0220), Precision `0.1050`, F1 `0.1815`, Acc `0.5845`, Brier `0.2347`, CM `[[4268, 3112], [181, 365]]`.
- **Enhanced Unweighted GradientBoosting (counterexample showing why accuracy fails)**: Acc `0.9311`, Recall `0.0000`, Precision `0.0000`, F1 `0.0000` (missed all 546 positive SAEs).

## 7. SHAP Changes
- Resolved `shap.Explainer` `TypeError: unsupported operand type(s) for -: 'str' and 'str'` on mixed categorical/numeric pipelines in `ai_engine/src/explainability/explainer.py` by transforming via the fitted `ColumnTransformer` and summing one-hot SHAP attributions back to raw clinical feature names.
- Generated `ai_engine/results/xai/safety_signal_v3_shap_importance.csv` (top driver: `exposure_duration_days` at `0.1042`).

## 8. API & Database Changes
- Fixed missing `import json` bug in `ai_engine/api/main.py` (`/api/v1/federated/results`).
- Added `POST /api/v1/predict/safety-signal-v3`, `GET /api/v1/products`, `GET /api/v1/trials/{trial_id}/treatment-arms`, `GET /api/v1/participants/{participant_id}/clinical-profile`.
- Fixed SQLite `if_exists="replace"` constraint loss and connection-locking bug in `ai_engine/src/database/db_service.py`; migrated `ayutrack_local.db` cleanly with v3 clinical tables.

## 9. Tests Executed & Actual Results
- `python ai_engine/src/data_generation/validator_v3.py` -> **PASSED (0 errors)**
- `pytest ai_engine/tests/test_suite.py -v` -> **20 / 20 PASSED in 8.34s** (covering v2.1 data, v3 data/FK/date checks, missing/invalid inputs, zero temporal leakage, all FastAPI endpoints, 12-sheet Excel linkage, and presence of all 25+ deliverables).

## 10. Expert Validation Documents Created (`expert_validation/`)
- Markdown guides & reports: `README_FOR_EXPERTS.md`, `PROJECT_OVERVIEW_V3.md`, `IMPLEMENTATION_BASELINE_AUDIT.md`, `CLINICAL_DATA_MODEL.md`, `SYNTHETIC_DATA_METHODOLOGY.md`, `SYNTHETIC_DATA_VALIDATION_REPORT.md`, `CLINICAL_WORKFLOW_DIAGRAM.md`, `PATIENT_SAFETY_PREDICTION_WORKFLOW.md`, `MODEL_EVALUATION_REPORT_V3.md`, `SHAP_EXPLAINABILITY_REPORT.md`, `DIGITAL_TWIN_DEMONSTRATION.md`, `API_ENDPOINT_REFERENCE.md`, `LIMITATIONS_AND_NON_CLAIMS.md`, `EXPERT_MEETING_PRESENTATION.md`, `FINAL_EXPERT_VALIDATION_SUMMARY.md`, `FINAL_EXPERT_READINESS_REPORT.md`.
- Excel workbooks (8): `MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx`, `ADVERSE_EVENT_DATA_DICTIONARY.xlsx`, `PATIENT_RISK_FEATURE_DICTIONARY.xlsx`, `SAMPLE_CLINICAL_RECORDS.xlsx`, `MEDICINE_EXPOSURE_CASE_STUDIES.xlsx`, `ADVERSE_EVENT_CASE_STUDIES.xlsx`, `SAE_RISK_PREDICTION_EXAMPLES.xlsx`, `DATA_QUALITY_ISSUES.xlsx`.
- Word forms (2): `EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx`, `EXPERT_FEEDBACK_FORM.docx`.

## 11. Known Limitations
- Synthetic data and fictional product compositions only (`is_synthetic = True`, `is_simulated_causality = True`).
- No clinical validation or regulatory approval; balanced weighting inflates probabilities (`Precision = 10.50%`, `Brier = 0.2347`).
- Trial-level delay/recruitment v1 models were not retrained on v2.1 (retain v1 behavior; distribution shift documented).
- Federated Learning remains a single-machine local FedAvg simulation (`0.5523` ROC-AUC).

## 12. Features Requiring Clinical Expert Decisions
- Ayurveda-specific formulation parameters (*Anupana*, *Bhavana*, phytochemical markers) to make mandatory vs. optional.
- Clinical actionability of the **30-day** prospective SAE window vs. 14/60-day horizons.
- Acceptable false-positive alert thresholds for CRC safety workflows.
- Sign-off role rules and escalation SLAs for `"Not yet assessed"` causality reviews.

## 13. Instructions for Demonstrating to Experts
1. Open `expert_validation/README_FOR_EXPERTS.md` and `expert_validation/EXPERT_MEETING_PRESENTATION.md`.
2. Walk through `expert_validation/SAMPLE_CLINICAL_RECORDS.xlsx` (25 participants traced across 12 sheets) and the 3 Case Study / Prediction Excel books.
3. Run the live terminal demo (`$env:PYTHONPATH="."; .\ai_engine\.venv\Scripts\python.exe ai_engine/demonstrate.py`) or Swagger UI (`.\ai_engine\.venv\Scripts\uvicorn.exe ai_engine.api.main:app --port 8000`).
4. Collect structured clinical feedback in `expert_validation/EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx` and `expert_validation/EXPERT_FEEDBACK_FORM.docx`.
