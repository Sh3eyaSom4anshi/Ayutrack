# AyuTrack / AIIA CTMS — Synthetic Data Validation Report (v3.0)

**Validator Script**: `ai_engine/src/data_generation/validator_v3.py`  
**Machine-Readable Output**: `ai_engine/data/synthetic_v3/validation_report_v3.json`  
**Overall Validation Result**: **PASSED (0 Errors, 2 Informational Data-Quality Warnings)**

---

## 1. Dataset Inventory & Record Counts

| Dataset CSV | Rows | Primary Key | Status |
|---|---|---|---|
| `trials.csv` | 300 | `trial_id` | PASSED |
| `research_sites.csv` | 15 | `site_id` | PASSED |
| `trial_sites.csv` | 1,371 | `trial_site_id` | PASSED |
| `participants.csv` | 63,358 | `participant_id` | PASSED |
| `visits.csv` | 113,451 | `visit_id` | PASSED |
| `investigational_products.csv` | 10 | `product_id` | PASSED |
| `formulation_ingredients.csv` | 20 | `ingredient_record_id` | PASSED |
| `treatment_arms.csv` | 600 | `treatment_arm_id` | PASSED |
| `patient_treatment_exposure.csv` | 48,429 | `exposure_id` | PASSED |
| `concomitant_medications.csv` | 32,954 | `medication_id` | PASSED |
| `adverse_events_v3.csv` | 46,117 | `adverse_event_id` | PASSED |
| `causality_assessments.csv` | 46,117 | `assessment_id` | PASSED |
| `patient_risk_v3.csv` | 40,438 | `participant_id` | PASSED |
| `data_quality_test_cases.csv` | 8 | `issue_id` | Quarantine Test Cases |

---

## 2. Structural & Temporal Integrity Verification

- **Primary Key Uniqueness**: 0 null PKs and 0 duplicate PKs across all 13 relational tables.
- **Foreign Key Referential Integrity**: All 21 FK checks passed (0 orphaned child records across products, ingredients, arms, exposures, concomitant meds, adverse events, causality assessments, and patient risk records).
- **Date Consistency**:
  - `treatment_start_date >= enrollment_date`: 0 violations.
  - `treatment_end_date >= treatment_start_date`: 0 violations.
  - `interruption_date >= treatment_start_date`: 0 violations.
  - `onset_date` within `[enrollment_date, snapshot_date]`: 0 violations.
  - `assessment_date >= onset_date`: 0 violations.
- **Prediction-Time Leakage Verification (`patient_risk_v3.csv`)**:
  - `prediction_date == outcome_window_start` and `outcome_window_end > prediction_date` for 100% of rows.
  - Unexposed records with `exposure_duration_days > 0`: 0 violations.

---

## 3. Observed Intentional Missingness & Incomplete Data Metrics

To ensure downstream validation and imputation pipelines are tested under realistic clinical research conditions, the following controlled incompleteness was observed and logged:
- `patient_treatment_exposure.actual_dose` missing: **471** rows (~0.97%)
- `patient_treatment_exposure.route == "Unknown"`: **366** rows
- `patient_treatment_exposure.adherence_status == "Unknown"`: **297** rows
- `concomitant_medications.medication_name` missing: **316** rows (~0.96%)
- `investigational_products.manufacturer == "Unknown"`: **1** product (`PROD_008`)
- `causality_assessments` with `"Not yet assessed"` or `"Unassessable"`: **5,068** records
- `adverse_events_v3.end_date` missing (ongoing events): **10,154** records
- Quarantine test cases documented in `data_quality_test_cases.csv`: **8** synthetic error cases (invalid dates, orphan participant, duplicate AE, missing onset date).
