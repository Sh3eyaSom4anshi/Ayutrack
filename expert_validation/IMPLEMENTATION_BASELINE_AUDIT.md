# AyuTrack / AIIA CTMS — Implementation Baseline Audit

**Audit Date**: December 1, 2026  
**Scope**: Complete pre-enhancement repository inspection covering data generation, database schema, ML pipelines, SHAP explainability, Digital Twin, Federated Learning, FastAPI endpoints, and existing `expert_validation/` documentation.

---

## 1. Executive Summary of Existing Baseline

The repository contains a working v2.1.0 multi-site AI engine prototype built around:
- **Persistent Multi-Site Generator** (`ai_engine/src/data_generation/multi_site_generator.py`, v2.1.0, seed=42) producing 300 trials, 15 persistent research sites, 1,371 trial-site links, 63,358 participants, 113,451 visits, 38,820 safety events, and 40,438 patient risk profiles.
- **Original v1 Artifacts Preserved**: `ai_engine/src/generate_data.py`, `ai_engine/src/vailidate_data.py`, `ai_engine/data/synthetic_v1_backup/`, notebooks `01`–`05`, and saved model pickles (`trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`, `safety_signal_model.pkl`).
- **Modular Python Packages**: `preprocessing/validator.py`, `risk_scoring/scorer.py`, `prediction/*`, `explainability/explainer.py`, `digital_twin/twin_engine.py`, `federated/simulation.py`, `database/db_service.py`, `evaluation/evaluator.py`.
- **FastAPI Backend & Demo CLI**: `ai_engine/api/main.py` and `ai_engine/demonstrate.py`.
- **Automated Test Suite**: `ai_engine/tests/test_suite.py` (14/14 passing at baseline).

---

## 2. Verified Baseline Findings (Code & Empirical Checks)

### 2.1 Missing Clinical & Pharmacovigilance Entities (Confirmed)
1. **No Investigational Product / Formulation / Ingredient Model**:
   - `research_sites`, `clinical_trials`, `trial_sites`, and `participants` exist, but there are **no tables or CSVs** for investigational products, Ayurveda multi-ingredient formulations, ingredient quantities, batch numbers, or product categories.
2. **No Treatment Arms or Patient Exposure Dataset**:
   - `clinical_trials` lists a single `therapeutic_area` and `trial_title`. There is no `treatment_arms` entity (dose, unit, route, frequency, duration, comparator flag) and no `patient_treatment_exposure` dataset tracking `treatment_start_date`, `treatment_end_date`, `interruption_date`, `dose_modification`, or `adherence_status`.
3. **Coarse Concomitant Medication Representation**:
   - `participants.csv` contains only a binary flag `current_medication_risk` (`0` or `1`). There is no structured `concomitant_medications` table with medication name, formulation, dose, frequency, route, start/end dates, or indication.
4. **Incomplete Adverse Event & Missing Causality Model**:
   - `safety_events.csv` and SQL `adverse_events` track only `event_id`, `trial_id`, `site_id`, `participant_id`, `event_date`, `event_type`, `severity`, `is_serious`, `reporting_deadline`, `reporting_status` (plus `outcome` in SQL).
   - Missing fields: `event_description`, `end_date`, `expectedness`, `action_taken`, `treatment_interruption`, `hospitalization_indicator`, `reporting_date`, and `investigational_product_exposure_id`.
   - **No causality assessment table exists** (`adverse_event_causality_assessments` with `assessment_id`, `assessed_by_role`, `suspected_product_id`, `causality_category`, `causality_rationale`, `assessment_date`, `assessment_method`, `assessment_status`).

### 2.2 Machine Learning & Data Pipeline Findings (Confirmed)
1. **Saved `.pkl` Models Were Trained on v1 Data — Severe Distribution Shift on v2.1 Data**:
   - Notebook `02_trial_delay_model.ipynb` reported on v1 test set (N=60): Accuracy `0.85`, Precision `0.80`, Recall `0.8333`, F1 `0.8163`, ROC-AUC `0.9491`.
   - Notebook `03_recruitment_model.ipynb` reported on v1 test set (N=60): Accuracy `0.9833`, Precision `1.00`, Recall `0.9524`, F1 `0.9756`.
   - Notebook `04_safety_signal_detection.ipynb` reported on v1 test set (N=6,446): Accuracy `0.5372`, Precision `0.0663`, Recall `0.6246`, F1 `0.1198`, ROC-AUC `0.5959` (`LogisticRegression(C=0.01, class_weight='balanced')`).
   - **Observed when evaluating v1 `.pkl` models directly on current v2.1 `ai_engine/data/synthetic/`**:
     - `trial_delay_model.pkl` on v2.1 (N=300): Accuracy `0.6133`, Precision `1.00`, Recall **`0.0333`**, F1 **`0.0645`**, ROC-AUC `0.8464`, PR-AUC `0.7916`. (Severe probability threshold mismatch due to shifted `site_quality` in v2.1.)
     - `recruitment_shortfall_model.pkl` on v2.1 (N=300): Accuracy `0.6567`, Precision `1.00`, Recall **`0.0190`**, F1 **`0.0374`**, ROC-AUC `0.7642`, PR-AUC `0.6344`.
     - `safety_signal_model.pkl` on v2.1 (N=40,438): Accuracy `0.5141`, Precision `0.0656`, Recall `0.6262`, F1 `0.1188`, ROC-AUC `0.5858`, PR-AUC `0.0694`, Confusion Matrix `[[19463, 18859], [791, 1325]]`.
2. **Synthetic Target Leakage in Trial Delay & Recruitment Models (Confirmed)**:
   - Both v1 (`generate_data.py`) and v2.1 (`multi_site_generator.py`) define `trial_delay` and `recruitment_shortfall` via top-percentile ranking of linear combinations of the exact predictor columns (`recruitment_rate`, `mean_site_activation_delay`, `overdue_visits`, `protocol_deviations`, `visit_completion_rate`).
3. **Patient Future SAE Target & Imbalance (Confirmed)**:
   - Target `future_sae` in v2.1 `patient_risk.csv` has a positive prevalence of **5.23%** (2,116 positives / 40,438 records), using strict 30-day lookback (`prediction_date = snapshot_date - 30 days`) and future outcome window `(prediction_date, snapshot_date]`.
   - Current 7 features (`age`, `medical_history_score`, `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `current_medication_risk`) contain **zero** medicine/formulation, dose, route, treatment duration, or prior interruption/modification features.
   - `04_safety_signal_detection.ipynb` used a row-level stratified split (`train_test_split(..., stratify=y)`) rather than patient/trial-aware grouping (though v2.1 has 1 row per participant, future multi-window data requires `GroupShuffleSplit` on `participant_id` / `trial_id`).
4. **Inaccuracy in Existing `expert_validation/MODEL_EVALUATION_REPORT.md`**:
   - The existing `MODEL_EVALUATION_REPORT.md` quoted approximate/inaccurate metrics (e.g., `0.7180` recall and `0.7245` ROC-AUC for safety signal) that do not match `04_safety_signal_detection.ipynb` (`0.6246` recall, `0.5959` ROC-AUC) or v2.1 measurements.
5. **FastAPI & Database Bugs Found During Inspection**:
   - **Bug in `ai_engine/api/main.py` line 180**: `return json.load(f)` is called in `/api/v1/federated/results` without `import json` at module level (raises `NameError` when hit).
   - **Bug in `ai_engine/src/database/db_service.py` line 132**: `df.to_sql(..., if_exists="replace")` drops and recreates SQLite/MySQL tables without primary keys or foreign key constraints, and `limit_rows=5000` leaves `participants`, `visits`, and `adverse_events` truncated while `protocol_deviations`, `ai_predictions`, `federated_experiments`, and `federated_client_metrics` have `0` rows.
   - **Federated Learning (`simulation.py`)**: Local single-process FedAvg simulation only (`SGDClassifier`, `epochs=3` triggers `ConvergenceWarning`, ROC-AUC `0.5523`); not production federated infrastructure.

---

## 3. Baseline Component Status Matrix

| Area | Current Status | Needs Modification? |
|---|---|---|
| Multi-site v2.1 datasets (`ai_engine/data/synthetic/`) | Working (7 CSVs + manifest) | Retain untouched; add `synthetic_v3/` with medicine, exposure, AE detail, causality, and quality issues |
| Database schema (`ai_engine/config/schema.sql`) | Working (14 tables) | Extend with non-breaking tables for products, formulations/ingredients, treatment arms, exposure, concomitant meds, AE details, and causality |
| `db_service.py` | Working with SQLite fallback | Fix `if_exists="replace"` constraint loss for structured clinical imports; add v3 migration/seeding |
| `ai_engine/api/main.py` | Working (except missing `import json`) | Fix `import json`; add medicine, exposure, AE/causality, and enhanced SAE endpoints |
| Patient SAE pipeline (`safety_signal.py` + model) | Working baseline (ROC-AUC 0.5858 on v2.1) | Audit, build leak-free v3 pipeline incorporating prediction-time treatment exposure features, benchmark against baseline |
| SHAP (`explainer.py`) | Working for 7-feature baseline | Update to dynamically reflect selected SAE pipeline features and schema |
| Digital Twin & Federated Simulation | Working prototypes | Retain; document scope & non-production FL status clearly |
| `expert_validation/` package | 13 baseline files present | Preserve existing files untouched; build full clinical expert validation package (dictionaries, case studies, workbooks, questionnaire, presentation, workflows, reports) |
