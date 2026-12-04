# AyuTrack / AIIA CTMS — FastAPI Endpoint Reference (v3.0.0)

Start server:
```powershell
$env:PYTHONPATH="."
.\ai_engine\.venv\Scripts\uvicorn.exe ai_engine.api.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

| Method & Path | Category | Purpose |
|---|---|---|
| `GET /health` | System | Reports health status, version (`3.0.0`), active DB mode (SQLite fallback / MySQL), and synthetic disclaimer. |
| `GET /api/v1/trials` | Clinical Trials | Lists synthetic trials (`limit` 1–300) with enrollment, visit rates, deviations, and delay/shortfall flags. |
| `GET /api/v1/trials/{trial_id}/digital-twin` | Digital Twin | Returns live KPIs, site breakdowns, safety summary, and Day 30–180 milestone trajectory. |
| `POST /api/v1/digital-twin/what-if` | Digital Twin | Simulates recruitment boost, overdue reduction, and additional Tier-1 sites. |
| `POST /api/v1/predict/trial-delay` | Risk Prediction | Predicts trial delay probability, 0–100 risk score, category, and SHAP explanation. |
| `POST /api/v1/predict/recruitment-shortfall` | Risk Prediction | Predicts recruitment shortfall probability, risk score, category, and SHAP explanation. |
| `POST /api/v1/predict/safety-signal` | Risk Prediction | Legacy v1 7-feature patient SAE risk endpoint (backward compatible). |
| `POST /api/v1/predict/safety-signal-v3` | Risk Prediction | **Enhanced v3** 18-feature exposure-aware SAE risk endpoint with SHAP explanations and disclaimer. |
| `GET /api/v1/products` | Medicine & Exposure (v3) | Lists all 10 synthetic investigational products and their multi-ingredient compositions. |
| `GET /api/v1/trials/{trial_id}/treatment-arms` | Medicine & Exposure (v3) | Returns planned treatment arms, doses, routes, and control indicators for a trial. |
| `GET /api/v1/participants/{participant_id}/clinical-profile` | Medicine & Exposure (v3) | Returns participant demographics, treatment exposures, concomitant meds, structured AEs, and simulated causality records. |
| `GET /api/v1/safety/deadlines` | Safety Surveillance | Tracks serious adverse event regulatory reporting deadlines (7/15 days). |
| `GET /api/v1/federated/results` | Federated Learning | Returns multi-site FedAvg simulation rounds and centralized baseline comparison JSON. |
