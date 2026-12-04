# AyuTrack / AIIA CTMS — Complete AI/ML Module Audit Report

**Audit Date**: December 4, 2026  
**Auditor Role**: Senior AI/ML Engineer & Python Code Auditor  
**Scope**: Complete inspection and verification of the Python AI/ML module (`ai_engine/`) prior to handover to the Java Spring Boot / MySQL / FastAPI backend teammate.

---

## 1. Executive Verdict

The AI/ML module architecture is **well-structured, reproducible, and cleanly separated from Spring Boot/MySQL backend logic**. Most core capabilities—synthetic clinical data generation (v2.1 and v3.0), data validation, `safety_signal_v3_model.pkl` future SAE prediction, SHAP explanations, Digital Twin + What-If simulation, and FastAPI inference endpoints—are **implemented, tested, and working**.

However, an honest technical audit identified **four genuine code defects** (all fixed and regression-tested during this audit) and **three important algorithmic/operational limitations** that must be disclosed to the backend teammate before production deployment.

---

## 2. Code Defects Discovered & Fixed During This Audit

Pre-fix backups were saved in `ai_engine/backups/pre_phase7_audit/`.

1. **`participant_id` Shadowed by `trial_id` in `ai_engine/src/preprocessing/validator.py`**:
   - *Defect*: `id_column_candidates = ["record_id", "trial_id", "participant_id", "id"]` checked `trial_id` before `participant_id`. When passing rows from `patient_risk.csv` or `patient_risk_v3.csv` (which contain both `trial_id` and `participant_id`), `predict_safety_signal` and `predict_safety_signal_v3` returned `record_id = "TRIAL_0001"` instead of the participant ID.
   - *Fix*: Reordered to `["record_id", "participant_id", "trial_id", "id"]`. Verified by `test_participant_id_not_shadowed_by_trial_id`.
2. **Digital Twin No-Op What-If Drift in `ai_engine/src/digital_twin/twin_engine.py`**:
   - *Defect*: `simulate_what_if_scenario` hardcoded `mean_activation_delay = 12.0 if add_tier1_sites > 0 else 18.0` instead of reading the trial's actual `mean_site_activation_delay`, and lacked a `sim_total_v > 0` guard. Consequently, a 0% no-op scenario on `TRIAL_0001` changed the health score from `80.72` to `83.09`.
   - *Fix*: Preserves actual `mean_site_activation_delay` when `add_tier1_sites == 0`, blends with `12.0` days only when new Tier-1 sites are added, and guards division by `sim_total_v`. Verified by `test_digital_twin_noop_what_if_preserves_baseline_health` (`delta == 0.0`).
3. **Federated Learning Majority-Class Collapse (`F1 = 0.0`) & Convergence Warnings in `ai_engine/src/federated/simulation.py`**:
   - *Defect*: `SGDClassifier` without class balancing on 5%-prevalence `patient_risk.csv` predicted all zeros (`centralized_pooled_f1 = 0.0`, `federated_global_f1 = 0.0`, masked by `95.05%` accuracy), and `max_iter=3` emitted 25 `ConvergenceWarning`s.
   - *Fix*: Switched local client updates to balanced `partial_fit` epochs (`compute_sample_weight("balanced", ...)`) and balanced centralized SGD baseline; added Precision, Recall, PR-AUC, and Confusion Matrix reporting. Zero warnings; Federated `Recall = 0.5584`, `F1 = 0.1062` (`ROC-AUC = 0.5536`, `99.55%` AUC retention vs. centralized `0.5561`).
4. **FastAPI Endpoint Metadata, Pandas4Warnings & Error Handling in `ai_engine/api/main.py`**:
   - *Defect*: `GET /health` returned `"version": "2.1.0"` despite `FastAPI(version="3.0.0")`; `.fillna("Unknown")` / `.fillna("")` on float64 columns triggered `Pandas4Warning`; `InputValidationError` was not caught as HTTP 422; `SafetySignalV3Input` bounds (`age <= 100`, `medical_history_score <= 10`) differed from `settings.py` (`age <= 120`, `medical_history_score <= 50`).
   - *Fix*: Updated `/health` to `"3.0.0"`, cast to `object` before `.fillna(...)`, wrapped prediction calls with `except InputValidationError -> HTTPException(422)`, and aligned `SafetySignalV3Input` bounds with `settings.py`.
5. **Minor Docstring Update in `ai_engine/src/prediction/loader.py`**:
   - Added `'safety_signal_v3'` to `load_model_pipeline` docstring.

---

## 3. Remaining Known Problems (Not Modified to Preserve Original Artifacts)

1. **v1 Trial-Level `.pkl` Distribution Shift on v2.1 Data**:
   - `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` were trained on v1 data (`synthetic_v1_backup/`). On v1 data they achieve `F1 = 0.9627` and `0.9463` (inflated by synthetic linear target formulas). When evaluated directly on v2.1 `synthetic/trials.csv`, **Recall drops to `0.0333` (4/120 delayed trials detected) and `0.0190` (2/105 shortfall trials detected)** due to site quality shifting upward in v2.1. Preserved per instruction; requires retraining on v2.1+ before production use.
2. **Low Precision on Balanced Patient SAE Models**:
   - Because `future_sae` prevalence is `~6.89%`, `safety_signal_v3_model.pkl` (`class_weight="balanced"`) achieves `66.85%` Recall at `10.50%` Precision (`Brier = 0.2347`). Probabilities represent relative triage priority, not calibrated absolute risk.
3. **Host File Lock During Pytest**:
   - `test_sample_workbook_linkage_and_required_deliverables` failed with `PermissionError` while `expert_validation/SAMPLE_CLINICAL_RECORDS.xlsx` was open in Microsoft Excel on the host desktop; the remaining **23 / 23** code, API, data, ML, and regression tests passed after final edits.
