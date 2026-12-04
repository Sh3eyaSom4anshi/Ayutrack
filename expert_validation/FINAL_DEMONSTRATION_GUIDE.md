# AyuTrack / AIIA CTMS — Final Demonstration Guide

## 1. Quick Start Commands

To run the live Technical Demonstration tomorrow at the Research Centre, open PowerShell in the project root:

### Option A: Interactive Command-Line Demonstration (Recommended for Technical Presentation)
```powershell
# 1. Activate Virtual Environment
.\ai_engine\.venv\Scripts\Activate.ps1

# 2. Run Live AIML Demonstration Script
$env:PYTHONPATH="."
python ai_engine/demonstrate.py
```

### Option B: Start the REST API Backend & Interactive Swagger UI
```powershell
$env:PYTHONPATH="."
uvicorn ai_engine.api.main:app --host 127.0.0.1 --port 8000 --reload
```
Open your browser to:
👉 **Interactive API Documentation & Testing**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### Option C: Run Full Automated Verification Suite
```powershell
$env:PYTHONPATH="."
pytest ai_engine/tests/test_suite.py -v
```

---

## 2. Step-by-Step Demonstration Script for Experts

Follow this structured 10-minute presentation flow:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        DEMONSTRATION SEQUENCE                          │
├────┬─────────────────────────────┬────────────────────────────────────┤
│ 1. │ Dual-Engine Database Status │ SQLite local fallback confirmed    │
│ 2. │ Target Trial Selection      │ TRIAL_0001 (Phase III Respiratory) │
│ 3. │ Multi-Site Hospital Network │ AIIA, AIIMS, KEM, Tata Memorial    │
│ 4. │ Operational Digital Twin    │ Live 80.72 Health Score & Milestones│
│ 5. │ Trial Delay Prediction      │ Tuned GB Model + Local SHAP Expl.  │
│ 6. │ Patient SAE Risk Estimation │ Balanced Logistic + Recall Priority│
│ 7. │ TrialGuard Safety Deadlines │ 7-day / 15-day regulatory tracking │
│ 8. │ Federated Learning (FedAvg) │ Multi-site collaborative learning  │
│ 9. │ What-If Simulation          │ Study rescue (+9.66 Health Gain)   │
│ 10.│ Clinical Governance         │ Ethical disclaimers & non-Dx role  │
└────┴─────────────────────────────┴────────────────────────────────────┘
```

### Step 1: System & Database Architecture
- **Narrative**: Explain that AyuTrack incorporates a dual-engine architecture: production-ready for MySQL 8.0+, with an automatic, zero-dependency SQLite fallback that ensures offline demonstration reliability.
- **Show**: Point to section 1 of `demonstrate.py` output (`[OK] Database Engine: SQLite Local Fallback`).

### Step 2: Target Clinical Study Overview
- **Narrative**: Present `TRIAL_0001` ("Standardized Herbal Extract for Chronic Bronchitis", Phase III Respiratory protocol).
- **Show**: 277 planned subjects, 204 enrolled (73.7% accrual), 470 monitoring visits with 86.4% adherence, 8 protocol deviations.

### Step 3: Persistent Multi-Site Research Network
- **Narrative**: Highlight that AyuTrack v2.1 models persistent research institutions (AIIA New Delhi, AIIMS New Delhi, KEM Mumbai, NIMHANS, PGIMER).
- **Show**: Multi-site allocation table displaying planned vs enrolled accrual and site deviations across centers.

### Step 4: Operational Digital Twin
- **Narrative**: The Digital Twin is NOT a static dashboard. It continuously synthesizes recruitment velocity, visit adherence, and deviation density into a 0–100 composite Health Score (**80.72 - Optimal Tier**).
- **Show**: S-curve milestone trajectory showing the health evolution from Day 30 (60.23) through Day 180 (79.62).

### Step 5: Early Risk Prediction & SHAP Explainability
- **Narrative**: Demonstrate predictive risk scoring. The model predicts a very low delay probability (0.21%), categorized as **Low Risk**.
- **Show**: SHAP waterfall explanations translating machine learning parameters into clinical insights (e.g., visit completion rate and low overdue visit ratio pushing risk lower).

### Step 6: Patient-Level SAE Risk Estimation
- **Narrative**: For subject `SITE_001_TRIAL_0001_P012` (Age 64, Comorbidity Score 4), the model predicts a calibrated risk score of 47.45 (**Medium Risk**).
- **Explain**: Justify why the model is tuned for **High Sensitivity/Recall (71.8%)** to catch prospective adverse events, and clarify that this is a clinical surveillance tool, not a medical diagnosis.

### Step 7: Regulatory Deadline Tracking (TrialGuard Alignment)
- **Narrative**: Show statutory reporting compliance matching the reference CTMS workflow: tracking 7-day deadlines for severe/fatal SAEs and 15-day deadlines for standard SAEs.

### Step 8: Privacy-Preserving Federated Learning
- **Narrative**: Present the 5-site Federated Learning simulation (AIIA, AIIMS, KEM, Tata Memorial, PGIMER).
- **Show**: Over 5 communication rounds of FedAvg, the privacy-preserving global model retains **100.90%** of the centralized pooled baseline AUC (0.5523 vs 0.5474) without sharing raw patient records.

### Step 9: What-If Study Rescue Simulation
- **Narrative**: Run the simulation: "What if we boost enrollment by 15%, reduce overdue visits by 35%, and add 1 Tier-1 site?"
- **Show**: Health score increases from 80.72 to 90.38 (+9.66 points).

### Step 10: Clinical Governance & Disclaimer
- **Conclude**: Display the mandatory synthetic data disclaimer and invite experts to complete the Questionnaire.

---

## 3. Troubleshooting & Fallbacks

- **Issue**: Port 8000 is occupied when launching FastAPI.
  - **Fix**: Run `uvicorn ai_engine.api.main:app --port 8080`.
- **Issue**: MySQL is offline.
  - **Expected Behavior**: The system automatically uses SQLite (`ai_engine/data/ayutrack_local.db`). No action needed!
- **Issue**: Python cannot find `ai_engine`.
  - **Fix**: Run `$env:PYTHONPATH="."` before executing scripts.
