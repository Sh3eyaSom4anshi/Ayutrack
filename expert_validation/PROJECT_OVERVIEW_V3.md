# AyuTrack / AIIA CTMS — Project Overview (v3.0 Clinical Enhancement)

*(Preserves original `PROJECT_OVERVIEW.md` untouched; summarizes the v3.0 architecture after adding medicine, treatment exposure, structured adverse events, and causality assessment.)*

## 1. Purpose
AyuTrack is a prototype AI-powered Clinical Trial Management System (CTMS) engineered to support multi-centre clinical trials with:
- Structured investigational product, multi-ingredient Ayurveda formulation, treatment arm, patient exposure, and concomitant medication tracking.
- Structured adverse event logging separated from clinical investigator causality assessment.
- Leak-free, prediction-time patient future Serious Adverse Event (SAE) risk estimation paired with SHAP explanations.
- Trial delay and recruitment shortfall early risk prediction.
- Operational Digital Twin KPIs and What-If scenario modeling.
- Reproducible local Federated Learning proof-of-concept simulation across persistent hospital sites.

## 2. End-to-End Architecture Layers
1. **Data & Clinical Storage Layer**:
   - `ai_engine/data/synthetic_v3/` (14 linked CSV datasets + `dataset_manifest_v3.json` + `validation_report_v3.json`).
   - `ai_engine/config/schema.sql` & `schema_v3_clinical.sql` (20 relational tables in MySQL/SQLite).
   - `ai_engine/src/database/db_service.py` (dual-engine MySQL + SQLite fallback).
2. **Validation & Preprocessing Layer**:
   - `ai_engine/src/data_generation/validator_v3.py` (PK/FK/date/leakage checks).
   - `ai_engine/src/preprocessing/validator.py` (strict schema, type, and physical bounds enforcement).
3. **Predictive ML & XAI Layer**:
   - Baseline v1 models (`trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`, `safety_signal_model.pkl`).
   - Enhanced exposure-aware v3 safety pipeline (`safety_signal_v3_model.pkl`).
   - SHAP probability-space explainer with additive raw-feature grouping (`ai_engine/src/explainability/explainer.py`).
4. **Operational Simulation Layer**:
   - Digital Twin (`ai_engine/src/digital_twin/twin_engine.py`).
   - Local FedAvg simulation (`ai_engine/src/federated/simulation.py`).
5. **REST API Layer**:
   - FastAPI (`ai_engine/api/main.py` v3.0.0) serving predictions, explanations, Digital Twin metrics, investigational products, treatment arms, and participant clinical profiles.
