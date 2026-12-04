# AyuTrack / AIIA CTMS — Guide for Clinical & Ayurveda Experts

Welcome to the **AyuTrack Clinical Trial Management System (CTMS)** Expert Review Package.  
This guide is written specifically for **Ayurveda physicians, clinical investigators, pharmacologists, pharmacovigilance officers, and biostatisticians**—no programming or machine learning background is required.

---

## 1. What Is AyuTrack?
AyuTrack is a prototype Clinical Trial Management System designed to help research centres (such as the All India Institute of Ayurveda and partner hospitals):
- Monitor multi-centre trial recruitment and visit adherence.
- Record investigational products, Ayurveda polyherbal formulations, treatment arms, and participant-level treatment exposure.
- Track structured adverse events (AEs), Serious Adverse Events (SAEs), and statutory reporting deadlines.
- Separate clinical investigator causality assessment from automated statistical risk monitoring.

---

## 2. What Does the AI / ML Module Do (and What Does It NOT Do)?
The AI/ML module provides **operational and safety decision support**:
- **Trial Delay & Recruitment Shortfall Risk**: Flags trials falling behind accrual or visit schedules.
- **Patient Future SAE Risk Estimate**: Uses historical data up to a specific `prediction_date` (including prior exposure, formulation category, dose, duration, concomitant medicines, missed visits, and prior AEs) to estimate the statistical risk of an SAE occurring in the **next 30 days**.
- **Explainable AI (SHAP)**: Explains *which factors pushed a risk estimate higher or lower* for a specific participant.
- **Digital Twin**: Displays a live operational health summary (0–100) and simulates "What-If" operational improvements.

**CRITICAL GOVERNANCE BOUNDARY**:
- The AI model **does NOT diagnose patients**, **does NOT recommend treatments**, and **does NOT decide whether a medicine caused an adverse event**.
- Causality (`Related`, `Possibly related`, `Unrelated`, etc.) is strictly entered and reviewed by qualified clinical investigators in a separate causality assessment record.

---

## 3. Why Medicine, Formulation & Exposure Data Were Added
Clinical experts noted that predicting safety risk without knowing *what formulation* a participant took, *at what dose*, *by which route*, and *for how long* makes safety interpretation incomplete. Therefore, AyuTrack v3.0 separates:
1. **Investigational Product**: The study medicine or placebo (`PROD_001`–`PROD_PLAC_10`).
2. **Formulation & Ingredients**: Multi-ingredient composition (e.g., botanical extract + carrier + quantities, marking unknowns transparently as `"Unknown"`).
3. **Treatment Arm**: Planned protocol regimen for the study arm.
4. **Patient Treatment Exposure**: What was *actually* administered, when it started/stopped, whether doses were reduced, or whether therapy was interrupted.
5. **Concomitant Medications**: Other medicines taken alongside the study product.

---

## 4. How Adverse Events & Causality Are Represented
- **Adverse Event Recording** captures objective clinical facts: event term, description, onset date, end date, severity (`Mild`/`Moderate`/`Severe`), seriousness, expectedness, outcome, action taken, hospitalization indicator, regulatory reporting deadline, and optional link to the exposure ID.
- **Causality Assessment** is stored in a **separate table** (`causality_assessments.csv` / `adverse_event_causality_assessments`) with assessor role, suspected product, WHO-UMC / Naranjo method, rationale, status, and categories (`Related`, `Possibly related`, `Unlikely related`, `Unrelated`, `Unassessable`, `Not yet assessed`).

---

## 5. How to Inspect the Attached Excel & Word Files
1. Start with **`SAMPLE_CLINICAL_RECORDS.xlsx`**: Trace ~25 fictional participants across 12 tabs (`Trials` -> `Research Sites` -> `Participants` -> `Investigational Products` -> `Formulations and Ingredients` -> `Treatment Arms` -> `Patient Treatment Exposure` -> `Concomitant Medication` -> `Visits` -> `Adverse Events` -> `Causality Assessments` -> `Patient Risk Predictions`).
2. Review the 3 Data Dictionaries (`MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx`, `ADVERSE_EVENT_DATA_DICTIONARY.xlsx`, `PATIENT_RISK_FEATURE_DICTIONARY.xlsx`) to check whether any clinical fields are missing.
3. Inspect the concrete examples in `MEDICINE_EXPOSURE_CASE_STUDIES.xlsx`, `ADVERSE_EVENT_CASE_STUDIES.xlsx`, `SAE_RISK_PREDICTION_EXAMPLES.xlsx`, and `DATA_QUALITY_ISSUES.xlsx`.
4. Record your review using **`EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx`** and **`EXPERT_FEEDBACK_FORM.docx`**.

---

## 6. Synthetic Demonstration vs. Implemented Software
- **Actual Working Software**: Database schema (SQLite/MySQL), data validation suite, trained ML pipelines, SHAP explainer, Digital Twin engine, local Federated Learning simulation, and FastAPI REST endpoints.
- **Synthetic Demonstration Data**: All patient IDs, hospital assignments, fictional product names (`AYU-SYNTH-*`), exposures, adverse events, and simulated causality labels (`is_synthetic = True`, `is_simulated_causality = True`). They are **not real clinical evidence**.
