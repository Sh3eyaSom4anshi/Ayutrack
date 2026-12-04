# AyuTrack / AIIA CTMS — Synthetic Data Generation Methodology (v3.0)

## 1. Lineage & Reproducibility
- **Generator Script**: `ai_engine/src/data_generation/clinical_v3_generator.py`
- **Generator Version**: `3.0.0` | **Random Seed**: `42`
- **Output Directory**: `ai_engine/data/synthetic_v3/` (preserves v1 in `synthetic_v1_backup/` and v2.1 in `synthetic/`).
- **Base Universe**: Builds directly on the 300 trials, 15 persistent research hospitals (`SITE_001`–`SITE_015`), 1,371 trial-site links, 63,358 participants, and 113,451 monitoring visits from v2.1.

## 2. Fictional Medicines, Formulations & Treatment Arms
- 10 synthetic products (`PROD_001`–`PROD_008` fictional Ayurveda-style formulations across 8 therapeutic areas, `PROD_COMP_09` synthetic active comparator, `PROD_PLAC_10` inert placebo).
- **No real medicinal formulas or clinical dosing guidance are claimed**: Product names use `AYU-SYNTH-*` and `Fictional *` ingredients, with `PROD_008` intentionally carrying `"Not provided"` composition and `"Unknown"` manufacturer to test incomplete metadata handling.
- 20 multi-ingredient rows in `formulation_ingredients.csv` (including `"Unknown"` quantities on selected carrier/blinded constituents).
- 600 treatment arms in `treatment_arms.csv` (1 investigational arm + 1 placebo/comparator arm per trial).

## 3. Patient Treatment Exposure & Concomitant Medications
- **48,429 exposure records** across enrolled participants:
  - ~4% remain `Unexposed` (enrolled/withdrawn before first dose).
  - ~96% start therapy 0–5 days after `enrollment_date`.
  - ~12% experience simulated `Dose_Reduced`, `Temporarily_Held`, or `Discontinued` events with logged `interruption_date`.
  - Intentional missingness injected: 471 missing `actual_dose`, 366 `"Unknown"` `route`, 297 `"Unknown"` `adherence_status`.
- **32,954 concomitant medication records**: Poisson counts conditioned on baseline `current_medication_risk`, with start dates spanning pre- and post-prediction periods (plus 316 intentionally missing `medication_name` entries).

## 4. Structured Adverse Events & Simulated Causality
- **46,117 structured adverse events** (`adverse_events_v3.csv`) with onset dates >= `treatment_start_date` in 85% of exposed cases (or >= `enrollment_date`), regulatory reporting deadlines (7/15/30 days), and 10,154 ongoing events with `end_date = NULL`.
- **46,117 separate causality records** (`causality_assessments.csv`) explicitly tagged `is_simulated_causality = True` across `Unlikely related` (13,547), `Possibly related` (12,083), `Unrelated` (11,641), `Related` (3,778), `Not yet assessed` (2,881), and `Unassessable` (2,187).

## 5. Strict Prediction-Time Feature Extraction (`patient_risk_v3.csv`)
- **40,438 participant risk rows** with `prediction_date = snapshot_date - 30 days`.
- **Zero Future Leakage Guarantee**:
  - Historical AEs/SAEs: `onset_date <= prediction_date`.
  - Historical visits: `planned_visit_date <= prediction_date`.
  - Exposure, duration, dose modifications, and interruptions: only counted if `treatment_start_date <= prediction_date` and `interruption_date <= prediction_date`.
  - Concomitant medications: only counted if `start_date <= prediction_date`.
  - Causality assessments: **excluded completely** from model inputs.
  - Future outcome `future_sae`: `1` iff any SAE occurred in `(prediction_date, snapshot_date]` (observed prevalence: **6.58%**).
