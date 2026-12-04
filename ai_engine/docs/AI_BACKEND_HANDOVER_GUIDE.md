# AyuTrack / AIIA CTMS — AI Engine Handover Guide for Backend Integration

**Audience**: Java Spring Boot, MySQL, and FastAPI Backend Developer  
**Purpose**: Documents everything needed to integrate `ai_engine` as an independent Python AI microservice behind Spring Boot without modifying Spring Boot or MySQL tables inside this repository.

---

## 1. Recommended Integration Architecture

```
Frontend (React/Next.js)
        │
        ▼
Java Spring Boot Backend (Auth, RBAC, Business Logic, MySQL Persistence)
        │  HTTP/REST (Internal Network, JSON)
        ▼
Python FastAPI AI Microservice (`ai_engine/api/main.py`, Port 8000)
        │
        ▼
Pure Python AI Modules (`ai_engine/src/prediction/`, `risk_scoring/`, `explainability/`, `digital_twin/`)
```

- **Important Separation**: Spring Boot remains the system of record for MySQL, user authentication, and clinical audit trails. Spring Boot fetches trial/participant/exposure records from MySQL, maps them to the JSON payloads below, calls FastAPI, and stores returned risk scores + SHAP explanations in `ai_predictions`.
- **Direct Python Import Option**: Any Python service can also call functions independently without FastAPI:
  - `from ai_engine.src.prediction import predict_safety_signal_v3, predict_trial_delay, predict_recruitment_shortfall`

---

## 2. Environment Setup & Service Startup

- **Python Version**: Python 3.13+ (tested in `ai_engine/.venv`, Python `3.13.5`)
- **Dependencies**: `pip install -r ai_engine/requirements.txt` (core ML/API runtime: `fastapi`, `uvicorn`, `pydantic`, `pandas`, `numpy`, `scikit-learn==1.9.1`, `joblib`, `shap==0.54.1`)
- **Saved Model Artifacts (`ai_engine/models/`)**:
  - `safety_signal_v3_model.pkl` (Enhanced 18-feature exposure-aware SAE pipeline)
  - `safety_signal_model.pkl` (Legacy 7-feature SAE pipeline)
  - `trial_delay_model.pkl` (6-feature trial delay pipeline)
  - `recruitment_shortfall_model.pkl` (3-feature recruitment pipeline)
- **Start FastAPI Service**:
  ```powershell
  $env:PYTHONPATH="."
  .\ai_engine\.venv\Scripts\uvicorn.exe ai_engine.api.main:app --host 127.0.0.1 --port 8000
  ```
  Swagger / OpenAPI spec for Spring Boot `RestClient` / `WebClient` / OpenAPI codegen: `http://127.0.0.1:8000/openapi.json` and `http://127.0.0.1:8000/docs`.

---

## 3. Core Prediction Endpoints & Exact JSON Contracts

### A. Health Check — `GET /health`
- **Response (`200 OK`)**:
  ```json
  {
    "status": "healthy",
    "system": "AyuTrack / AIIA CTMS AI Engine",
    "version": "3.0.0",
    "database": "SQLite (Local Dual-Engine)",
    "timestamp": "2026-12-04T18:29:00+00:00",
    "disclaimer": "Synthetic prototype AI engine. Not intended for direct clinical decision making."
  }
  ```

### B. Enhanced Patient Future 30-Day SAE Risk — `POST /api/v1/predict/safety-signal-v3`
- **Required Features (18 total, all observed `<= prediction_date`)**:
  - Numeric mandatory: `age` (0–120), `medical_history_score` (0–50), `previous_adverse_events` (0–500), `previous_serious_events` (0–100), `visit_missed_count` (0–50), `days_since_last_visit` (0–3650), `current_medication_risk` (0/1), `is_exposed_at_pred_date` (0/1), `exposure_duration_days` (0–3650), `prior_dose_modification` (0/1), `prior_treatment_interruption` (0/1), `concomitant_medication_count` (0–50), `is_control_or_placebo` (0/1)
  - Numeric optional (nullable): `actual_dose` (0.0–100000.0 or `null`)
  - Categorical: `product_category` (string, e.g., `"Classical_Ayurvedic"`, `"Standardized_Herbal_Extract"`, `"Herbo_Mineral"`, `"Comparator"`, `"Placebo"`, `"Unexposed"`), plus optional `formulation_type`, `administration_route`, `frequency` (`null` or string).
- **Sample Request**:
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
- **Observed Response (`200 OK`)**:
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
- **Validation Errors**: Missing required fields or out-of-range values return **`HTTP 422 Unprocessable Entity`**.

### C. Trial Delay Prediction — `POST /api/v1/predict/trial-delay`
- **Features (6)**: `recruitment_rate` (0.0–1.0), `number_of_sites` (1–50), `mean_site_activation_delay` (0.0–365.0), `protocol_deviations` (0–1000), `visit_completion_rate` (0.0–1.0), `overdue_visits` (0–10000).
- **Sample Request**:
  ```json
  {
    "record_id": "TRIAL_0001",
    "recruitment_rate": 0.7365,
    "number_of_sites": 6,
    "mean_site_activation_delay": 18.5,
    "protocol_deviations": 8,
    "visit_completion_rate": 0.8638,
    "overdue_visits": 64,
    "include_explanation": true
  }
  ```

### D. Recruitment Shortfall Prediction — `POST /api/v1/predict/recruitment-shortfall`
- **Features (3)**: `recruitment_rate` (0.0–1.0), `number_of_sites` (1–50), `mean_site_activation_delay` (0.0–365.0).

### E. Digital Twin, What-If, Clinical Profile & Federated Endpoints
- `GET /api/v1/trials?limit=25`
- `GET /api/v1/trials/{trial_id}/digital-twin`
- `POST /api/v1/digital-twin/what-if` (`{"trial_id": "TRIAL_0001", "recruitment_boost_pct": 15.0, "overdue_reduction_pct": 35.0, "add_tier1_sites": 1}`)
- `GET /api/v1/products` | `GET /api/v1/trials/{trial_id}/treatment-arms` | `GET /api/v1/participants/{participant_id}/clinical-profile`
- `GET /api/v1/safety/deadlines?limit=20`
- `GET /api/v1/federated/results`

---

## 4. Spring Boot Integration Notes for Teammate
1. **Use `POST /api/v1/predict/safety-signal-v3`** (not legacy `/safety-signal`) for new patient safety workflows, ensuring Spring Boot filters exposures, interruptions, and concomitant meds strictly `<= prediction_date` before calling FastAPI.
2. **Never auto-populate `adverse_event_causality_assessments` from AI responses**. Causality must remain a human investigator entry in Spring Boot.
3. **Retraining Advisory**: Before relying on `/predict/trial-delay` or `/predict/recruitment-shortfall` in production, retrain `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` on real CTMS operational outcomes (or v2.1+ data).
4. **CSV vs MySQL in Operational Endpoints**: Currently `/api/v1/trials*`, `/api/v1/products`, `/api/v1/participants/*/clinical-profile`, and `DigitalTwinEngine` read from `ai_engine/data/synthetic*` CSVs. In production, Spring Boot should own MySQL queries and pass feature payloads to `/api/v1/predict/*`.
