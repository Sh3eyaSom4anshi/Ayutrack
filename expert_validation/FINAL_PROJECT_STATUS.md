# AyuTrack / AIIA CTMS — Final Project Status Report

## 1. Development Status Summary

| Area | Status | Notes |
|---|---|---|
| **Synthetic Data Generation** | **COMPLETE** | Persistent multi-site generator (`multi_site_generator.py`) generates 7 relational datasets with full referential integrity and metadata. |
| **Dataset Validation** | **COMPLETE** | Automated validator (`validator.py`) verifies all 7 datasets across PKs, FKs, dates, and ranges (100% pass). |
| **Exploratory Data Analysis** | **COMPLETE** | `01_data_exploration.ipynb` re-executed and verified. |
| **Model 1: Trial Delay Prediction** | **COMPLETE** | Tuned Gradient Boosting pipeline persisted, modularized into `predict_trial_delay`, validated with SHAP. |
| **Model 2: Recruitment Shortfall Prediction** | **COMPLETE** | Tuned Gradient Boosting pipeline persisted, modularized into `predict_recruitment_shortfall`; synthetic leakage documented. |
| **Model 3: Patient Safety Signal Detection** | **COMPLETE** | Balanced Logistic Regression pipeline persisted, modularized into `predict_safety_signal`, evaluated with High Recall focus. |
| **Explainable AI (SHAP)** | **COMPLETE** | Recovered `05_explainable_ai.ipynb` (was 0 bytes); modularized cached explainers in `ai_engine.src.explainability`. |
| **Risk Scoring System** | **COMPLETE** | Standardized in `ai_engine.src.risk_scoring.scorer` (0–100 scale, Low/Medium/High tiers). |
| **Digital Twin Module** | **COMPLETE** | Built `twin_engine.py` with live KPIs, composite Health Index, milestone trajectories (Day 30–180), and What-If simulator. |
| **Federated Learning Simulation** | **COMPLETE** | Built `simulation.py` with 5 hospital clients, FedAvg parameter aggregation, and centralized baseline comparison. |
| **Database Architecture** | **COMPLETE** | 15-table DDL schema (`schema.sql`), seed data (`seed_data.sql`), dual MySQL/SQLite engine (`db_service.py`). |
| **Backend REST API** | **COMPLETE** | FastAPI service (`ai_engine/api/main.py`) with 10 production endpoints and interactive Swagger UI. |
| **Automated Testing Suite** | **COMPLETE** | 14/14 unit & integration tests passing (`pytest ai_engine/tests/test_suite.py`). |
| **Documentation & Reports** | **COMPLETE** | 13 comprehensive reports, data dictionary (`.xlsx`), questionnaires (`.docx`), feedback forms (`.docx`), summary PDF. |

---

## 2. Automated Test Results

Ran on **November 18, 2026**:
```
platform win32 -- Python 3.13.5, pytest-9.2.0, pluggy-1.7.0
rootdir: C:\Users\Administrator\OneDrive\Desktop\2nd yr vit syllabus\EDI\Ayutrack
collected 14 items

ai_engine\tests\test_suite.py ..............                             [100%]

============================= 14 passed in 7.80s ==============================
```

- `test_synthetic_data_integrity`: **PASSED**
- `test_pipeline_loading_and_interface` (x3 models): **PASSED**
- `test_missing_features_raises_error`: **PASSED**
- `test_out_of_bounds_feature_raises_error`: **PASSED**
- `test_valid_input_ordering`: **PASSED**
- `test_probability_conversion`: **PASSED**
- `test_risk_category_mapping`: **PASSED**
- `test_trial_delay_prediction`: **PASSED**
- `test_recruitment_shortfall_prediction`: **PASSED**
- `test_safety_signal_prediction`: **PASSED**
- `test_trial_digital_twin_generation`: **PASSED**
- `test_what_if_simulation`: **PASSED**

---

## 3. Known Limitations & Technical Disclosure

1. **Synthetic Target Formulations**:
   - `trial_delay` and `recruitment_shortfall` were generated using deterministic linear functions of the input features. The models learn the synthetic rules rather than real-world biological or operational dynamics.
2. **Prototype Risk Thresholds**:
   - The $[0, 40, 70, 100]$ risk category cutoffs are operational heuristics, not clinically validated diagnostic thresholds.
3. **Simulated Federated Learning**:
   - The Federated Learning module is a local multi-process simulation proof-of-concept. It does not include formal differential privacy noise or cryptographic secure aggregation (SMPC).
4. **Non-Clinical Surveillance Role**:
   - Patient SAE risk estimates are intended for proactive clinical trial monitoring and CRC prioritization; they are not medical diagnoses.

---

## 4. Exact Inventory of Files Created or Modified

### Modified / Recovered Files
- `ai_engine/requirements.txt` (Converted from UTF-16LE to clean UTF-8)
- `ai_engine/notebooks/05_explainable_ai.ipynb` (Recovered from 0 bytes using SQLite IPython history)

### Newly Created Core Engine Modules
- `ai_engine/config/settings.py` (Centralized settings, bounds, thresholds)
- `ai_engine/config/schema.sql` (15-table relational CTMS DDL schema)
- `ai_engine/config/seed_data.sql` (Seed demonstration data)
- `ai_engine/src/data_generation/multi_site_generator.py` (Persistent multi-site generator)
- `ai_engine/src/data_generation/validator.py` (7-dataset validation suite)
- `ai_engine/src/preprocessing/validator.py` (Strict inference input validation)
- `ai_engine/src/risk_scoring/scorer.py` (Unified 0–100 risk scoring & categorization)
- `ai_engine/src/prediction/loader.py` (Cached pipeline loader)
- `ai_engine/src/prediction/trial_delay.py` (Trial delay prediction)
- `ai_engine/src/prediction/recruitment.py` (Recruitment shortfall prediction)
- `ai_engine/src/prediction/safety_signal.py` (Patient SAE risk prediction)
- `ai_engine/src/prediction/__init__.py` (Prediction subpackage exports)
- `ai_engine/src/explainability/explainer.py` (Cached SHAP explainer & narrative generator)
- `ai_engine/src/digital_twin/twin_engine.py` (Digital Twin, Health Score, What-If simulation)
- `ai_engine/src/digital_twin/__init__.py`
- `ai_engine/src/federated/simulation.py` (Multi-site FedAvg simulation)
- `ai_engine/src/federated/__init__.py`
- `ai_engine/src/database/db_service.py` (Dual MySQL/SQLite database service)
- `ai_engine/src/database/__init__.py`
- `ai_engine/src/evaluation/evaluator.py` (Multi-metric evaluation utilities)
- `ai_engine/api/main.py` (FastAPI REST backend with 10 endpoints)
- `ai_engine/demonstrate.py` (Live terminal demonstration script)
- `ai_engine/tests/test_suite.py` (Automated 14-test test suite)
- `.env.example` and `ai_engine/.env.example` (Safe environment variable templates)

### Expert Validation Folder (`expert_validation/`)
- `PROJECT_OVERVIEW.md`
- `EXISTING_IMPLEMENTATION_AUDIT.md`
- `DATA_QUALITY_VALIDATION_REPORT.md`
- `DATA_DICTIONARY.xlsx`
- `SYNTHETIC_DATA_GENERATION_METHODOLOGY.md`
- `DATABASE_SCHEMA_AND_SEED.md`
- `AI_MODULE_DOCUMENTATION.md`
- `MODEL_EVALUATION_REPORT.md`
- `EXPERT_VALIDATION_QUESTIONNAIRE.docx`
- `EXPERT_FEEDBACK_TEMPLATE.docx`
- `FINAL_DEMONSTRATION_GUIDE.md`
- `FINAL_PROJECT_STATUS.md`
- `EXPERT_AUDIT_AND_VALIDATION_SUMMARY.pdf`
