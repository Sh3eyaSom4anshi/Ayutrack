# AyuTrack / AIIA CTMS — Existing Implementation Audit

## 1. Audit Overview

This document presents a rigorous line-by-line audit of the pre-existing AyuTrack codebase, notebooks, models, and synthetic datasets.

---

## 2. Component-by-Component Audit Findings

| Component | Status | Severity | Issues Discovered | Actions Taken |
|---|---|---|---|---|
| **Synthetic Data Generator** (`generate_data.py`) | Implemented but requires correction | **High** | 1. Site IDs were coupled strictly to individual trials (`TRIAL_0001_SITE_01`), preventing multi-trial hospital representation and federated learning.<br>2. Target leakage: `trial_delay` was generated as a linear sum of features supplied to the model.<br>3. Severe leakage: `recruitment_shortfall` used `recruitment_rate` (75% weight), which was also the primary input feature.<br>4. Missing regulatory deadline tracking fields. | 1. Preserved original `generate_data.py` untouched.<br>2. Created enhanced `multi_site_generator.py` with 15 persistent fictional research hospitals participating in multiple trials.<br>3. Added regulatory SAE reporting deadlines (7-day/15-day) matching TrialGuard workflow.<br>4. Added dataset manifest and provenance flags. |
| **Data Validation** (`vailidate_data.py`) | Partially implemented | **Medium** | 1. Typo in filename (`vailidate_data.py`).<br>2. Completely omitted `patient_risk.csv` from validation.<br>3. Deprecated pandas `.join` syntax. | 1. Preserved legacy file.<br>2. Built comprehensive `validator.py` covering all 7 datasets, checking PK/FK referential integrity, dates, ranges, and visit status logic. |
| **Data Exploration Notebook** (`01_data_exploration.ipynb`) | Implemented and working | **Low** | Executed cleanly, but paths were relative and outputs were not exported into a reusable summary. | Re-executed end-to-end; verified that all charts and distributions render without runtime errors. |
| **Trial Delay Model** (`02_trial_delay_model.ipynb`) | Implemented and working | **High** | 1. Target leakage in synthetic data formula.<br>2. Risk column named `Risk_Level` (inconsistent with other notebooks).<br>3. Model persisted as scikit-learn Pipeline with `SimpleImputer` and `GradientBoostingClassifier`. | 1. Validated and retained existing model pickle `trial_delay_model.pkl`.<br>2. Wrapped inference into modular `predict_trial_delay` function with strict input validation.<br>3. Standardized risk category output to `Risk_Category`. |
| **Recruitment Model** (`03_recruitment_model.ipynb`) | Implemented and working | **High** | 1. Extreme target leakage: `recruitment_rate` alone accounts for >90% of model feature importance and >0.35 SHAP importance.<br>2. Model learns synthetic generator math rather than operational prognostics. | 1. Retained existing model pickle `recruitment_shortfall_model.pkl`.<br>2. Explicitly documented the synthetic rule learning in model documentation.<br>3. Modularized into `predict_recruitment_shortfall`. |
| **Safety Signal Model** (`04_safety_signal_detection.ipynb`) | Implemented and working | **Medium** | 1. Severe class imbalance (~5% positive SAE cases).<br>2. Balanced logistic regression shifts probabilities; raw accuracy is misleading.<br>3. Good temporal separation: historical predictors strictly $\le$ `prediction_date`. | 1. Retained existing model pickle `safety_signal_model.pkl`.<br>2. Added PR-AUC and Confusion Matrix reporting.<br>3. Added explicit disclaimer that predictions are clinical surveillance estimates, not diagnoses. |
| **Explainable AI** (`05_explainable_ai.ipynb`) | Partially implemented / Corrupted | **Critical** | The file `05_explainable_ai.ipynb` was **0 bytes** on disk! Notebook code had been executed in a prior Jupyter session but not flushed to disk. | 1. Recovered all 41 cells from SQLite IPython history (`C:\Users\Administrator\.ipython\profile_default\history.sqlite`).<br>2. Reconstructed full notebook with markdown headers.<br>3. Tested execution end-to-end (`PASSED`).<br>4. Modularized SHAP explainer into `ai_engine.src.explainability.explainer`. |
| **Risk Scoring System** | Implemented but requires correction | **Medium** | 1. Inconsistent column naming (`Risk_Level` vs `Risk_Category`).<br>2. Triplicate implementations of classification logic across notebooks.<br>3. Thresholds [0, 40, 70, 100] are synthetic heuristics without documented calibration. | 1. Built unified `ai_engine.src.risk_scoring.scorer`.<br>2. Standardized output schema across all models.<br>3. Added documented heuristic disclosure. |
| **Digital Twin Module** | Missing | **Critical** | No operational digital twin existed in the original repository. | Built `ai_engine.src.digital_twin.twin_engine` computing live KPIs, multi-site rankings, milestone trajectories (Day 30–180), and What-If simulation. |
| **Federated Learning Module** | Missing | **Critical** | No federated learning code existed. Site IDs were not partitioned for multi-client learning. | Built `ai_engine.src.federated.simulation` implementing local hospital clients, FedAvg parameter aggregation, and centralized baseline comparison. |
| **Database & API Integration** | Missing | **Critical** | No SQL schema, no seed data, no API backend existed in the project. | 1. Created `schema.sql` (15 tables).<br>2. Created `seed_data.sql`.<br>3. Built `db_service.py` with dual MySQL/SQLite support.<br>4. Built FastAPI REST API (`ai_engine/api/main.py`). |
| **Dependencies & Configuration** | Implemented but requires correction | **Medium** | `requirements.txt` was encoded in UTF-16LE, causing read errors in text editors. | Converted `requirements.txt` to clean UTF-8; added `.env.example` and `settings.py`. |

---

## 3. What Was Retained, Fixed, and Added

### Retained
- Original synthetic datasets (backed up in `ai_engine/data/synthetic_v1_backup/`).
- Original training notebooks (`01_data_exploration.ipynb` to `04_safety_signal_detection.ipynb`).
- Original trained model artifacts:
  - `trial_delay_model.pkl`
  - `recruitment_shortfall_model.pkl`
  - `safety_signal_model.pkl`
- Original feature importance and prediction CSV exports.

### Fixed
- Reconstructed `05_explainable_ai.ipynb` from IPython history (was 0 bytes).
- Converted `requirements.txt` from UTF-16LE to clean UTF-8.
- Resolved target leakage documentation across models.
- Standardized inconsistent risk scoring terminology (`Risk_Category`).

### Added
- Multi-site persistent generator (`multi_site_generator.py`).
- Comprehensive data validator (`validator.py`).
- Digital Twin Engine (`twin_engine.py`).
- Federated Learning Simulation (`simulation.py`).
- Dual-Engine Database Service (`db_service.py`) with SQLite local fallback.
- SQL DDL schema and seed files (`schema.sql`, `seed_data.sql`).
- FastAPI REST backend (`api/main.py`).
- Live demonstration CLI (`demonstrate.py`).
- Automated 14-test pytest suite (`ai_engine/tests/test_suite.py`).
