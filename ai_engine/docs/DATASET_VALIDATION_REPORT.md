# AyuTrack / AIIA CTMS — Dataset Validation & Integrity Report

**Audit Date**: December 4, 2026  
**Validators Executed**: `ai_engine/src/data_generation/validator.py` (v2.1) and `ai_engine/src/data_generation/validator_v3.py` (v3.0)

---

## 1. Dataset Generations Present in Repository

| Directory | Version | Purpose | Original Preserved? |
|---|---|---|---|
| `ai_engine/data/synthetic_v1_backup/` | v1.0 | Original single-trial-coupled backup (6 CSVs) | Yes (untouched) |
| `ai_engine/data/synthetic/` | v2.1.0 | Multi-site baseline (15 persistent sites, 300 trials; used by Digital Twin & FL) | Yes (untouched) |
| `ai_engine/data/synthetic_v3/` | v3.0.0 | Extended clinical data (medicines, ingredients, arms, exposures, conmeds, structured AEs, causality, leak-free `patient_risk_v3.csv`) | Yes (seed=42) |

---

## 2. Automated Validation Execution Results

### A. v2.1 Dataset Validator (`validator.py`)
- **Result**: **PASSED** (`Total Errors: 0`, `Total Warnings: 0`)
- Verified: `trials.csv` (300), `research_sites.csv` (15), `trial_sites.csv` (1,371), `participants.csv` (63,358), `visits.csv` (113,451), `safety_events.csv` (38,820), `patient_risk.csv` (40,438).

### B. v3.0 Clinical Dataset Validator (`validator_v3.py`)
- **Result**: **PASSED** (`Errors: 0`, `Warnings: 2` informational missingness notifications)
- **Dataset Counts & Key Integrity**:
  - `trials.csv` (`300`), `research_sites.csv` (`15`), `trial_sites.csv` (`1,371`), `participants.csv` (`63,358`), `visits.csv` (`113,451`)
  - `investigational_products.csv` (`10`): 8 fictional Ayurveda formulations (`AYU-SYNTH-*`), 1 comparator, 1 placebo (`PROD_008` intentionally has `"Not provided"` / `"Unknown"` metadata).
  - `formulation_ingredients.csv` (`20`): Multi-ingredient composition rows with quantities and units (`mg`, `mL`, `Unknown`).
  - `treatment_arms.csv` (`600`): 2 arms per trial linked to `trials.csv` and `investigational_products.csv`.
  - `patient_treatment_exposure.csv` (`48,429`): Links enrolled participants to treatment arms/products (`treatment_start_date >= enrollment_date`, `treatment_end_date >= treatment_start_date`, `interruption_date >= treatment_start_date` all verified with `0` violations).
  - `concomitant_medications.csv` (`32,954`): Linked to participants and trials.
  - `adverse_events_v3.csv` (`46,117`): All `onset_date` values fall within `[enrollment_date, snapshot_date]` (`0` violations).
  - `causality_assessments.csv` (`46,117`): Linked 1:1 to `adverse_events_v3.csv` (`assessment_date >= onset_date` verified with `0` violations; explicitly flagged `is_simulated_causality = True`).
  - `patient_risk_v3.csv` (`40,438`): Strict `prediction_date == outcome_window_start < outcome_window_end` verified with `0` violations; `0` unexposed rows have `exposure_duration_days > 0`.
  - `data_quality_test_cases.csv` (`8`): Explicit quarantine test cases for invalid dates, orphan participants, duplicate AEs, and missing onset dates.

### C. Intentional Realistic Missingness Tracked
- `patient_treatment_exposure.actual_dose` missing: `471` rows
- `patient_treatment_exposure.route == "Unknown"`: `366` rows
- `patient_treatment_exposure.adherence_status == "Unknown"`: `297` rows
- `concomitant_medications.medication_name` missing: `316` rows
- `investigational_products.manufacturer == "Unknown"`: `1` product (`PROD_008`)
- `causality_assessments` `"Not yet assessed"` or `"Unassessable"`: `5,068` rows
- `adverse_events_v3.end_date` missing (ongoing): `10,154` rows

---

## 3. Data Leakage & Target Construction Findings

1. **Trial Delay (`trial_delay`) & Recruitment Shortfall (`recruitment_shortfall`)**:
   - **Leakage Confirmed**: Both v1 (`generate_data.py`) and v2.1 (`multi_site_generator.py`) construct binary labels by taking the top 40% (`trial_delay`) and top 35% (`recruitment_shortfall`) of standardized linear combinations of the exact same operational columns (`recruitment_rate`, `mean_site_activation_delay`, `overdue_visits`, `protocol_deviations`, `visit_completion_rate`) plus Gaussian noise ($\sigma=0.20$). Models trained on these labels learn a synthetic generator formula rather than real-world longitudinal outcomes.
2. **Patient Future SAE (`future_sae` in `patient_risk.csv` and `patient_risk_v3.csv`)**:
   - **Leak-Free Verified**: Features only aggregate events, visits, exposures, dose modifications, interruptions, and concomitant medications occurring on or before `prediction_date = snapshot_date - 30 days`. Target `future_sae` reflects SAEs strictly in `(prediction_date, snapshot_date]`. Causality assessments are excluded from ML features.
3. **Synthetic Realism & Assumptions**:
   - All hospital names, product codes (`AYU-SYNTH-*`), patient ages/scores, and causality categories (`is_simulated_causality=True`) are fictional simulations. They must not be presented as clinical evidence.
