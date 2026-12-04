# AyuTrack AI Engine (`ayutrack-ai-engine`)

AI/ML microservice and clinical research intelligence engine for **AyuTrack / AIIA Clinical Trial Management System (CTMS)**.

> **SYNTHETIC DATA & NON-CLINICAL DISCLAIMER**  
> All datasets, hospital profiles, fictional product names (`AYU-SYNTH-*`), participant records, risk thresholds, and simulated causality labels in this repository are **synthetic** and intended solely for technical prototyping, software integration, and clinical expert review. They have **not** been clinically validated and must **not** be used for medical diagnosis, patient treatment, or autonomous regulatory decisions.

---

## 1. Objectives & Core Capabilities

1. **Trial Delay Risk Prediction** (`predict_trial_delay`): Evaluates operational trial indicators (`recruitment_rate`, `number_of_sites`, `mean_site_activation_delay`, `protocol_deviations`, `visit_completion_rate`, `overdue_visits`) to score study delay risk.
2. **Recruitment Shortfall Prediction** (`predict_recruitment_shortfall`): Evaluates enrollment accrual velocity and site activation delays.
3. **Patient Future 30-Day SAE Risk Estimation** (`predict_safety_signal_v3` + legacy `predict_safety_signal`): Uses strictly prediction-time (`<= prediction_date`) baseline factors, adverse-event history, visit adherence, investigational product exposure, dose/route/duration, prior dose modifications/interruptions, and concomitant medication counts to prioritize proactive safety monitoring. *Strictly separate from human investigator causality assessment.*
4. **Explainable AI (SHAP)** (`ai_engine/src/explainability/explainer.py`): Generates positive/negative feature-attribution explanations aligned with each saved scikit-learn pipeline.
5. **Operational Digital Twin & What-If Simulation** (`DigitalTwinEngine`): Computes live 0–100 composite Trial Health Scores, multi-site performance breakdowns, Day 30–180 milestone trajectories, and rescue scenario simulations.
6. **Multi-Site Federated Learning Simulation** (`FederatedSimulationServer`): Local balanced FedAvg proof-of-concept simulation across 5 persistent fictional research sites (`SITE_001`–`SITE_005`) benchmarked against a pooled centralized baseline.
7. **Synthetic Clinical Data Pipeline** (`ai_engine/src/data_generation/`): Reproducible v2.1 multi-site generator (`multi_site_generator.py`) and v3.0 clinical medicine/exposure/causality generator (`clinical_v3_generator.py`) with automated integrity validators (`validator.py`, `validator_v3.py`).

---

## 2. Technology Stack

- **Language**: Python 3.13+ (tested on Python 3.13.5)
- **ML & XAI**: `scikit-learn==1.9.1`, `shap==0.54.1`, `joblib`, `numpy`, `pandas`
- **API Microservice**: `fastapi`, `uvicorn`, `pydantic`
- **Database Layer**: `SQLAlchemy`, `sqlite3` local fallback (MySQL 8.0+ compatible DDL in `ai_engine/config/schema.sql` and `schema_v3_clinical.sql`)
- **Testing & Reporting**: `pytest`, `openpyxl`, `python-docx`, `reportlab`

---

## 3. Repository Architecture

```text
ayutrack-ai-engine/
├── .env.example                                  # Safe environment variable template
├── .gitignore                                    # Excludes .venv, secrets, caches, zips, local DBs
├── README.md                                     # Project guide & Spring Boot integration overview
├── ai_engine/
│   ├── api/main.py                               # FastAPI REST microservice (v3.0.0)
│   ├── config/
│   │   ├── settings.py                           # Paths, feature lists, validation bounds, risk thresholds
│   │   ├── schema.sql                            # Master 20-table DDL (MySQL / SQLite)
│   │   ├── schema_v3_clinical.sql                # Additive v3 medicine, exposure & causality migration
│   │   └── seed_data.sql                         # Demonstration seed records
│   ├── data/
│   │   ├── README.md                             # Synthetic dataset inventory & exclusion notes
│   │   ├── synthetic/                            # v2.1 multi-site CSVs + dataset_manifest.json
│   │   ├── synthetic_v3/                         # v3.0 medicine, exposure, AE & causality CSVs
│   │   └── processed/                            # EDA & prediction exports
│   ├── docs/                                     # Audit, evaluation, SAE audit & Spring Boot handover docs
│   ├── models/                                   # Saved sklearn pipelines (.pkl) & evaluation CSVs
│   ├── notebooks/                                # Jupyter notebooks (01_data_exploration to 05_explainable_ai)
│   ├── results/                                  # Evaluation JSONs, SHAP CSVs & FedAvg experiment results
│   ├── src/
│   │   ├── data_generation/                      # Multi-site v2.1 & clinical v3 generators + validators
│   │   ├── preprocessing/                        # Strict input schema & bounds validator
│   │   ├── prediction/                           # Loader, trial_delay, recruitment, safety_signal (+ v3 trainer)
│   │   ├── risk_scoring/                         # Standardized 0-100 risk score & Low/Medium/High tiers
│   │   ├── explainability/                       # Cached SHAP explainer & human-readable text generator
│   │   ├── digital_twin/                         # DigitalTwinEngine & What-If simulator
│   │   ├── federated/                            # Balanced FedAvg local simulation
│   │   ├── evaluation/                           # Multi-metric classifier evaluation helper
│   │   └── database/                             # Dual-engine MySQL / SQLite fallback service
│   ├── tests/test_suite.py                       # 24 automated unit, leakage & API tests
│   ├── demonstrate.py                            # End-to-end terminal demonstration script
│   └── requirements.txt                          # Pinned Python dependencies
└── expert_validation/                            # Clinical review package (Excel workbooks, Word forms, docs)
```

---

## 4. Setup & Local Execution

### 4.1 Environment Setup
```powershell
python -m venv ai_engine\.venv
.\ai_engine\.venv\Scripts\Activate.ps1
pip install -r ai_engine\requirements.txt
copy .env.example .env
```

### 4.2 Run Synthetic Data Validation & Live CLI Demo
```powershell
$env:PYTHONPATH="."
python ai_engine/src/data_generation/validator.py
python ai_engine/src/data_generation/validator_v3.py
python ai_engine/demonstrate.py
```

### 4.3 Retrain / Evaluate v3 Patient SAE Model or Run Federated Simulation
```powershell
$env:PYTHONPATH="."
python ai_engine/src/prediction/train_safety_v3.py
python ai_engine/src/federated/simulation.py
```

### 4.4 Run Automated Tests
```powershell
$env:PYTHONPATH="."
pytest ai_engine/tests/test_suite.py -v
```
*(Close any open Excel windows locking `expert_validation/SAMPLE_CLINICAL_RECORDS.xlsx` before running all 24 tests.)*

---

## 5. FastAPI Microservice & Endpoints

Start the FastAPI service:
```powershell
$env:PYTHONPATH="."
uvicorn ai_engine.api.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive OpenAPI / Swagger docs: `http://127.0.0.1:8000/docs`

### Available Endpoints (Verified in `ai_engine/api/main.py`)
| Method & Path | Purpose |
|---|---|
| `GET /health` | System health, version (`3.0.0`), active DB engine, disclaimer |
| `GET /api/v1/trials` | List synthetic trials (`limit` 1–300) |
| `GET /api/v1/trials/{trial_id}/digital-twin` | Live Digital Twin KPIs, site breakdown, Day 30–180 milestones |
| `POST /api/v1/digital-twin/what-if` | Operational intervention simulation |
| `POST /api/v1/predict/trial-delay` | Trial delay probability, risk score (0–100), category & SHAP |
| `POST /api/v1/predict/recruitment-shortfall` | Recruitment shortfall risk score & SHAP |
| `POST /api/v1/predict/safety-signal` | Legacy v1 7-feature patient SAE risk estimate |
| `POST /api/v1/predict/safety-signal-v3` | Enhanced v3 18-feature exposure-aware SAE risk estimate & SHAP |
| `GET /api/v1/products` | Synthetic investigational products & multi-ingredient compositions |
| `GET /api/v1/trials/{trial_id}/treatment-arms` | Planned treatment arms for a trial |
| `GET /api/v1/participants/{participant_id}/clinical-profile` | Participant exposures, conmeds, AEs & simulated causality |
| `GET /api/v1/safety/deadlines` | Regulatory SAE reporting deadlines |
| `GET /api/v1/federated/results` | Multi-site FedAvg simulation results |

### Example Request & Response (`POST /api/v1/predict/safety-signal-v3`)
**Request**:
```json
{
  "record_id": "SITE_001_TRIAL_0002_P001",
  "age": 21,
  "medical_history_score": 5,
  "previous_adverse_events": 0,
  "previous_serious_events": 0,
  "visit_missed_count": 0,
  "days_since_last_visit": 3,
  "current_medication_risk": 1,
  "is_exposed_at_pred_date": 1,
  "actual_dose": 500.0,
  "exposure_duration_days": 38,
  "prior_dose_modification": 0,
  "prior_treatment_interruption": 0,
  "concomitant_medication_count": 3,
  "is_control_or_placebo": 0,
  "product_category": "Herbo_Mineral",
  "formulation_type": "Vati",
  "administration_route": "Oral",
  "frequency": "BID",
  "include_explanation": true
}
```
**Observed Response (`200 OK`)**:
```json
{
  "record_id": "SITE_001_TRIAL_0002_P001",
  "model_name": "safety_signal_v3",
  "predicted_class": 1,
  "predicted_probability": 0.7098,
  "risk_score": 70.98,
  "risk_category": "High",
  "explanation": [
    "Active concomitant medications count pushed the prediction towards a higher predicted risk.",
    "Cumulative treatment exposure duration (days) pushed the prediction towards a higher predicted risk.",
    "Medication regimen risk score pushed the prediction towards a higher predicted risk.",
    "Participant age pushed the prediction towards a lower predicted risk.",
    "Medical history risk score pushed the prediction towards a higher predicted risk."
  ],
  "disclaimer": "Statistical future SAE risk estimate for proactive monitoring only; not a medical diagnosis or causality determination.",
  "timestamp": "2026-12-02T13:59:59.496773+00:00"
}
```

---

## 6. Spring Boot Backend Integration Requirements

See [ai_engine/docs/AI_BACKEND_HANDOVER_GUIDE.md](ai_engine/docs/AI_BACKEND_HANDOVER_GUIDE.md) for full integration contracts:
1. Run FastAPI as an internal microservice behind Spring Boot (authentication, RBAC, and MySQL persistence stay in Spring Boot).
2. Always filter treatment exposures, interruptions, and concomitant medications strictly `<= prediction_date` before calling `/api/v1/predict/safety-signal-v3`.
3. Keep investigator causality (`adverse_event_causality_assessments`) strictly separate from ML predictions.
4. Note that legacy v1 trial-level models (`trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`) require retraining on v2.1+ or real CTMS data before production deployment (documented in [ai_engine/docs/ML_MODEL_EVALUATION_REPORT.md](ai_engine/docs/ML_MODEL_EVALUATION_REPORT.md)).
