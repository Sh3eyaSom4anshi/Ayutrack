# AyuTrack / AIIA CTMS — Expert Meeting Presentation (15 Slides)

---

## Slide 1: AyuTrack Project Introduction
- **Title**: AyuTrack — AI-Powered Clinical Trial Management & Safety Intelligence Prototype
- **Audience**: Ayurveda Physicians, Clinical Investigators, Pharmacologists, Pharmacovigilance Officers, Biostatisticians
- **Purpose Today**: Technical demonstration & structured clinical expert validation of our data model, safety risk pipeline, and explainability workflows.

---

## Slide 2: The Clinical Trial Management & Safety Problem
- Multi-centre Ayurveda and integrative medicine trials involve complex polyherbal formulations, multi-site adherence challenges, and strict SAE reporting timelines.
- **Core Operational Gaps**:
  - Delayed detection of recruitment shortfalls and overdue visits across sites.
  - Patient safety monitoring requires integrating **formulation/exposure details**, **concomitant therapies**, and **visit adherence**—without conflating statistical alerts with medical causality.

---

## Slide 3: Current System Architecture
- **Dual-Engine Database Layer**: Production-ready MySQL 8.0+ DDL (`schema.sql`) + automatic zero-dependency SQLite fallback (`ayutrack_local.db`).
- **Validation & Preprocessing**: Automated referential integrity and leakage checks (`validator_v3.py`, `preprocessing/validator.py`).
- **AI & Simulation Layer**: Risk Prediction (`trial_delay`, `recruitment_shortfall`, `safety_signal_v3`), SHAP Explainability, Digital Twin, Local FedAvg Simulation.
- **REST API**: FastAPI backend (`http://127.0.0.1:8000/docs`).

---

## Slide 4: Existing Synthetic Data Structure (v2.1 -> v3.0)
- **300** Synthetic Trials across **15** Persistent Fictional Research Sites (`SITE_001`–`SITE_015`, modeled on AIIA, AIIMS, KEM, Tata Memorial, PGIMER, NIMHANS, etc.).
- **63,358** Participants | **113,451** Monitoring Visits | **46,117** Structured Adverse Events | **40,438** Prediction-Time Patient Risk Profiles.
- *All records carry `is_synthetic = True` and are strictly fictional.*

---

## Slide 5: Why Medicine & Formulation Data Matter
- Prior baseline used only 7 generic features (`age`, `medical_history_score`, `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `current_medication_risk`).
- Clinical experts flagged that **interpreting adverse events requires knowing the medicine, polyherbal ingredients, dose, route, duration, and co-medications**.
- v3.0 separates **Investigational Products**, **Multi-Ingredient Formulations**, **Treatment Arms**, **Actual Patient Exposure**, and **Concomitant Medications**.

---

## Slide 6: Treatment Exposure Data Model
| Entity | Key Fields | Purpose |
|---|---|---|
| `investigational_products` | `product_id`, `formulation_type`, `product_category`, `composition_summary` | Study product identity (handles `"Unknown"` safely) |
| `formulation_ingredients` | `ingredient_name`, `part_used`, `ingredient_quantity`, `quantity_unit` | Multi-ingredient Ayurveda formulation breakdown |
| `treatment_arms` | `arm_name`, `planned_dose`, `administration_route`, `control_or_comparator_indicator` | Protocol-planned arm assignment |
| `patient_treatment_exposure` | `actual_dose`, `treatment_start_date`, `treatment_end_date`, `interruption_date`, `dose_modification`, `adherence_status` | Actual longitudinal exposure per participant |
| `concomitant_medications` | `medication_name`, `dose`, `frequency`, `start_date`, `end_date`, `indication` | Structured co-medication history |

---

## Slide 7: Structured Adverse Event Recording
- Captures objective safety data in `adverse_events`:
  - `event_term`, `event_description`, `onset_date`, `end_date`
  - `severity` (`Mild`/`Moderate`/`Severe`), `seriousness`, `expectedness`, `SAE_indicator`
  - `outcome`, `action_taken`, `treatment_interruption`, `hospitalization_indicator`
  - `reporting_date`, `reporting_deadline` (7-day expedited / 15-day SAE / 30-day non-SAE), `investigational_product_exposure_id`

---

## Slide 8: Separate Investigator Causality Assessment
- Stored in a **dedicated table** (`adverse_event_causality_assessments`):
  - `assessed_by_role`, `suspected_product_id`, `assessment_method` (`WHO-UMC` / `Naranjo` / `Pending`), `causality_rationale`, `assessment_status`.
  - Categories: `Related`, `Possibly related`, `Unlikely related`, `Unrelated`, `Unassessable`, `Not yet assessed`.
- **Strict Rule**: The ML engine **never** assigns causality; simulated rows carry `is_simulated_causality = True`.

---

## Slide 9: Future 30-Day SAE Risk Prediction Workflow
- **Time-Aware Split**: Train (`<= 2026-10-16`, N=32,512) vs. Test (`> 2026-10-16`, N=7,926) with **0 participant overlap** and **0 trial overlap**.
- **Zero Future Leakage**: Only exposures, interruptions, concomitant meds, visits, and AEs occurring `<= prediction_date` are extracted.
- **Measured Result**: Adding exposure features improved **ROC-AUC from 0.6189 to 0.6704**, **PR-AUC from 0.1042 to 0.1370**, and **Recall from 64.65% to 66.85%**.
- *Suggested Visual*: `SAE_RISK_PREDICTION_EXAMPLES.xlsx` + ROC/Confusion Matrix comparison table.

---

## Slide 10: Example Synthetic Participant Journey
- Trace a participant end-to-end in `SAMPLE_CLINICAL_RECORDS.xlsx`:
  - Enrolment -> Treatment Arm Assignment -> `patient_treatment_exposure` (`treatment_start_date`, dose, duration) -> Concomitant Meds -> Visit Adherence -> Adverse Event (`onset_date`) -> Investigator Causality Assessment -> 30-Day SAE Risk Score & SHAP Explanation.

---

## Slide 11: SHAP Explainability for Clinicians
- Top global drivers in `safety_signal_v3_model.pkl` (`safety_signal_v3_shap_importance.csv`):
  1. `exposure_duration_days` (`0.1042`)
  2. `current_medication_risk` (`0.0265`)
  3. `concomitant_medication_count` (`0.0238`)
  4. `age` (`0.0159`)
  5. `visit_missed_count` (`0.0151`)
- Explains *why the statistical model flagged a participant*, never claiming medical causation.

---

## Slide 12: Operational Digital Twin Demonstration
- Live 0–100 **Trial Health Score** across recruitment, visit completion, overdue ratio, deviations, and activation delay.
- **Observed `TRIAL_0001` Demo**:
  - Health Score: **80.72 / 100.0 (`Optimal`)**
  - Day 30 -> Day 180 trajectory (`60.23` -> `79.62`)
  - What-If Rescue Simulation (`+15%` recruitment, `-35%` overdue visits, `+1` Tier-1 site) -> **90.38 (+9.66 pts)**.
- *Suggested Demo*: Live Swagger UI `GET /api/v1/trials/TRIAL_0001/digital-twin` and `POST /api/v1/digital-twin/what-if`.

---

## Slide 13: Current Limitations & Transparency
- Synthetic data only; fictional product names (`AYU-SYNTH-*`); not clinically validated.
- Unbalanced safety prevalence (`~6.89%`) means balanced models yield high Recall (`66.85%`) with low Precision (`10.50%`) — useful for triage, not diagnosis.
- Trial-level delay/shortfall models exhibit synthetic target rule-learning and distribution shift between v1 and v2.1.
- Federated Learning (`0.5523` AUC) is a local simulation proof-of-concept.

---

## Slide 14: Specific Questions for Clinical Experts
1. Which Ayurveda-specific formulation parameters (e.g., *Anupana*, *Kalpana*, standardization markers, heavy-metal/herb-drug checks) should be mandatory vs. optional?
2. Is a **30-day** prospective SAE prediction window clinically actionable for CRC follow-up, or would 14/60 days be better?
3. Are WHO-UMC and Naranjo causality scales sufficient, and who should sign off on assessments?
4. How should false-positive triage alerts be presented so they support CRCs without causing alert fatigue?

---

## Slide 15: Feedback Collection & Next Steps
- Distribute **`EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx`** and **`EXPERT_FEEDBACK_FORM.docx`**.
- Walk through **`SAMPLE_CLINICAL_RECORDS.xlsx`** and **`DATA_QUALITY_ISSUES.xlsx`**.
- **Next Phase**: Incorporate expert schema revisions -> Connect CTMS Frontend -> Run pilot observational validation with institutional ethics oversight.
