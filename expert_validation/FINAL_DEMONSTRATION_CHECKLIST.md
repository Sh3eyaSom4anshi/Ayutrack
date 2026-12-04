# AyuTrack / AIIA CTMS — Final Pre-Expert Demonstration Checklist

**Audit Date**: December 2, 2026  
**Demonstration Target**: Clinical Researchers, Ayurveda Physicians, Pharmacologists, Safety Officers, and Biostatisticians  
**Overall Readiness**: Ready for Clinical Expert Review (with documented prototype boundaries below)

---

## 1. Files to Open in Exact Meeting Order

Open folder `expert_validation/` and present in this sequence:

1. **`README_FOR_EXPERTS.md`** — Plain-language orientation for non-ML clinicians.
2. **`EXPERT_MEETING_PRESENTATION.md`** — 15-slide structured walkthrough deck.
3. **`SAMPLE_CLINICAL_RECORDS.xlsx`** — 25 coherent synthetic participants traced across 12 linked tabs *(Note: close Excel before running automated tests that read this file).*
4. **Data Dictionaries (for schema sign-off)**:
   - `MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx` (44 rows)
   - `ADVERSE_EVENT_DATA_DICTIONARY.xlsx` (26 rows)
   - `PATIENT_RISK_FEATURE_DICTIONARY.xlsx` (21 rows)
5. **Clinical Case Studies & Examples**:
   - `MEDICINE_EXPOSURE_CASE_STUDIES.xlsx` (5 scenarios)
   - `ADVERSE_EVENT_CASE_STUDIES.xlsx` (5 scenarios with simulated causality boundary)
   - `SAE_RISK_PREDICTION_EXAMPLES.xlsx` (10 held-out temporal test examples + SHAP)
   - `DATA_QUALITY_ISSUES.xlsx` (10 representative issues + observed v3 counts)
6. **Workflow & Governance References**:
   - `CLINICAL_WORKFLOW_DIAGRAM.md`
   - `LIMITATIONS_AND_NON_CLAIMS.md`
7. **Expert Review Capture Forms**:
   - `EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx` (Sections A–H)
   - `EXPERT_FEEDBACK_FORM.docx`

---

## 2. 10-Minute Demonstration Script

- **Minute 0–1 (Context & Disclaimer)**: Open `README_FOR_EXPERTS.md`. State clearly: all data, fictional product codes (`AYU-SYNTH-*`), and simulated causality labels are synthetic (`is_synthetic = True`); no clinical validation or medical-device claims are made.
- **Minute 1–3 (Medicine, Formulation & Exposure Model)**: Walk through `MEDICINE_EXPOSURE_CASE_STUDIES.xlsx` and `SAMPLE_CLINICAL_RECORDS.xlsx` tabs 4–8 to show separation between `investigational_products`, `formulation_ingredients` (polyherbal Ayurveda breakdown), `treatment_arms`, `patient_treatment_exposure`, and `concomitant_medications`.
- **Minute 3–5 (Adverse Events vs. Investigator Causality)**: Show `ADVERSE_EVENT_CASE_STUDIES.xlsx` and `CLINICAL_WORKFLOW_DIAGRAM.md`. Emphasize that AE intake (`adverse_events_v3.csv`) and human causality (`causality_assessments.csv`) are separate tables, and the ML model **never** assigns causality.
- **Minute 5–7 (Leak-Free Future 30-Day SAE Prediction & SHAP)**: Walk through `SITE_001_TRIAL_0002_P001` in `SAE_RISK_PREDICTION_EXAMPLES.xlsx` and run the live FastAPI Swagger UI (`http://127.0.0.1:8000/docs`). Highlight that adding exposure features improved ROC-AUC from `0.6189` to `0.6704` (`Recall = 66.85%`, `PR-AUC = 0.1370`).
- **Minute 7–9 (Digital Twin & Data Quality)**: Run `GET /api/v1/trials/TRIAL_0001/digital-twin` (`Health Score = 80.72`) and `POST /api/v1/digital-twin/what-if`. Show `DATA_QUALITY_ISSUES.xlsx` to discuss mandatory vs. optional clinical fields.
- **Minute 9–10 (Expert Feedback Hand-off)**: Open `EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx` and `EXPERT_FEEDBACK_FORM.docx` to capture formal recommendations.

---

## 3. Sample Participant ID & Exact Linked Records to Demonstrate

Use **`SITE_001_TRIAL_0002_P001`** (verified directly across `synthetic_v3/` CSVs and live API):

| Entity / File | Exact Linked Record ID | Key Observed Details |
|---|---|---|
| **Participant** (`participants.csv`) | `SITE_001_TRIAL_0002_P001` | `TRIAL_0002` \| `SITE_001` (AIIA, New Delhi) \| Enrolled `2026-09-25` \| Age `21` \| `medical_history_score=5` \| `current_medication_risk=1` |
| **Treatment Arm** (`treatment_arms.csv`) | `ARM_TRIAL_0002_EXP` | Investigational Arm assigned to `PROD_003` (`AYU-SYNTH-ONC-03`) |
| **Product** (`investigational_products.csv`) | `PROD_003` | `Synthetic Adjuvant Rasayana Vati` \| `Herbo_Mineral` \| `Vati` |
| **Exposure** (`patient_treatment_exposure.csv`) | `EXP_SITE_001_TRIAL_0002_P001` | `500.0 mg` \| `BID` \| `Oral` \| Started `2026-09-27` \| `adherence_status=High` \| `Ongoing` |
| **Concomitant Meds** (`concomitant_medications.csv`) | `CM_SITE_001_TRIAL_0002_P001_1..3` | 3 co-meds started `2026-09-06`, `2026-10-18`, `2026-10-24` (all `<= prediction_date`) |
| **Risk Snapshot** (`patient_risk_v3.csv`) | `prediction_date = 2026-11-04` | `exposure_duration_days=38`, `concomitant_medication_count=3`, `previous_adverse_events=0` |
| **v3 SAE Model Prediction** | `safety_signal_v3` | `predicted_class=1`, `predicted_probability=0.7098`, `risk_score=70.98`, `risk_category="High"` |
| **Future Outcome** *(Retrospective Only)* | `AE_SITE_001_TRIAL_0002_P001_2` | `Joint_Stiffness` \| Onset `2026-11-18` (inside `(2026-11-04, 2026-12-04]`) \| `SAE_indicator=True` \| Deadline `2026-12-03` |
| **Simulated Causality** (`causality_assessments.csv`) | `CAUS_AE_SITE_001_TRIAL_0002_P001_2` | `causality_category="Unrelated"` (`Naranjo`, `is_simulated_causality=True`) — demonstrates that statistical risk != causality |

---

## 4. Exact API Startup, Requests & Observed Responses

Start FastAPI server:
```powershell
$env:PYTHONPATH="."
.\ai_engine\.venv\Scripts\uvicorn.exe ai_engine.api.main:app --host 127.0.0.1 --port 8000
```

### Observed Live HTTP Responses (Verified December 2, 2026)

1. **`GET /health`** -> **HTTP 200**
   ```json
   {"status": "healthy", "system": "AyuTrack / AIIA CTMS AI Engine", "version": "2.1.0", "database": "SQLite (Local Dual-Engine)", "disclaimer": "Synthetic prototype AI engine. Not intended for direct clinical decision making."}
   ```
2. **`GET /api/v1/products`** -> **HTTP 200**
   - Returns `total_products: 10`, `is_synthetic: true`, starting with `PROD_001` (`AYU-SYNTH-MET-01`) + nested `ingredients`.
3. **`GET /api/v1/trials/TRIAL_0001/treatment-arms`** -> **HTTP 200**
   - Returns `2` arms (`ARM_TRIAL_0001_EXP`, `ARM_TRIAL_0001_CTRL`), `is_synthetic: true`.
4. **`GET /api/v1/participants/SITE_001_TRIAL_0002_P001/clinical-profile`** -> **HTTP 200**
   - Returns `1` exposure, `3` concomitant medications, `2` adverse events, `2` simulated causality records, plus synthetic disclaimer.
5. **`POST /api/v1/predict/safety-signal-v3`** (Valid Payload for `SITE_001_TRIAL_0002_P001`) -> **HTTP 200**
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
     "disclaimer": "Statistical future SAE risk estimate for proactive monitoring only; not a medical diagnosis or causality determination."
   }
   ```
6. **`POST /api/v1/predict/safety-signal-v3`** (Missing `age`) -> **HTTP 422** (`Field required`)
7. **`POST /api/v1/predict/safety-signal-v3`** (Invalid `age=200`, `actual_dose=-25.0`) -> **HTTP 422** (bounds validation rejected)
8. **`POST /api/v1/predict/safety-signal-v3`** (Unknown product/route/dose: `actual_dose: null`, `product_category: "Unknown"`, `formulation_type: "Unknown"`, `administration_route: "Unknown"`, `frequency: "Unknown"`) -> **HTTP 200** (`predicted_probability: 0.6911`, `risk_score: 69.11`, `risk_category: "Medium"`, graceful imputation + disclaimer).

---

## 5. Expected Model Limitations & Thresholds

- **Classification Threshold**: `0.50` default probability cutoff on balanced `LogisticRegression(C=0.05, class_weight="balanced")`. Risk categories apply heuristic cutoffs on `risk_score = round(prob * 100, 2)`: `Low (<40)`, `Medium (40–<70)`, `High (>=70)`.
- **Imbalance & Calibration**: On `6.89%` positive SAE prevalence, `class_weight="balanced"` achieves `66.85%` Recall at `10.50%` Precision (`ROC-AUC = 0.6704`, `PR-AUC = 0.1370`, `Brier = 0.2347`). Probabilities represent **relative triage priority**, not calibrated clinical incidence.
- **Uninformative Feature**: `frequency` has only 1 non-null level (`BID`) in exposed records (`Mean |SHAP| = 0.00002`).

---

## 6. Key Questions to Ask Clinical Experts

1. Which Ayurveda-specific formulation parameters (*Anupana*, *Bhavana*, standardization markers, heavy-metal testing) are mandatory for safety review?
2. Is a **30-day** prospective SAE prediction window clinically actionable, or should 14/60-day horizons be evaluated?
3. What precision/alert-volume trade-off is acceptable for CRC safety follow-ups without causing alert fatigue?
4. Are WHO-UMC and Naranjo causality methods sufficient, and which investigator roles should hold sign-off authority?

---

## 7. Features That MUST NOT Be Described as Clinically Validated

- All risk scores, `Low/Medium/High` thresholds, and `safety_signal_v3_model.pkl` predictions.
- `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` (trained on v1 synthetic formulas; show recall drop on v2.1).
- Digital Twin Health Score weights (`35/30/15/10/10`) and S-curve milestone interpolation.
- Local Federated Learning proof-of-concept (`0.5523` ROC-AUC; no formal DP/SMPC).
- Fictional product compositions (`AYU-SYNTH-*`) and simulated causality labels (`is_simulated_causality = True`).

---

## 8. Errors or Incomplete Features Observed During Audit

1. **SQLite Database Scope**: `ayutrack_local.db` holds a `2,000`-participant v3 subset (not all `63,358` rows) and `visits` currently has `0` rows in `ayutrack_local.db` because `import_v3_clinical_tables()` focused on the new medicine/exposure/AE/causality tables; live MySQL was **NOT TESTED**.
2. **Locked Office Files During Audit**: `SAMPLE_CLINICAL_RECORDS.xlsx`, `ADVERSE_EVENT_DATA_DICTIONARY.xlsx`, `DATA_DICTIONARY.xlsx`, `MEDICINE_EXPOSURE_CASE_STUDIES.xlsx`, `EXPERT_FEEDBACK_TEMPLATE.docx`, and `EXPERT_VALIDATION_QUESTIONNAIRE.docx` were locked by active Excel/Word processes on the host machine during the final open-file check (close Excel/Word before running `pytest`).
3. **Minor Metadata String**: `GET /health` still returns `"version": "2.1.0"` inside its JSON body even though FastAPI app `version` is `"3.0.0"`.
