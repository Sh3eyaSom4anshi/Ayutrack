# AyuTrack / AIIA CTMS — Project Overview & Architecture

## 1. Executive Summary

**AyuTrack** is an AI-powered Clinical Trial Management System (CTMS) designed specifically for integrative medicine and multi-centre Ayurvedic clinical trials, developed in collaboration with research institutes like the **All India Institute of Ayurveda (AIIA), New Delhi**.

The objective of AyuTrack is to provide clinical researchers, principal investigators (PIs), and clinical research coordinators (CRCs) with real-time operational intelligence:
- Predicting study completion delays and participant recruitment shortfalls early.
- Proactively flagging high-risk patients likely to experience Serious Adverse Events (SAEs).
- Providing explainable, human-readable insights using Shapley Additive Explanations (SHAP).
- Visualizing an Operational Digital Twin of trial health and site-level capacity.
- Enabling privacy-preserving Federated Learning across multi-centre research hospitals without transferring sensitive patient records.

---

## 2. Artificial Intelligence & Machine Learning Scope

The AIML scope in the current AyuTrack AI Engine covers four core modules:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        AYUTRACK AI ENGINE                              │
├─────────────────────┬────────────────────┬─────────────────────────────┤
│ 1. DIGITAL TWIN     │ 2. RISK PREDICTION │ 3. EXPLAINABLE AI (SHAP)    │
│  - Trial Health KPI │  - Trial Delay     │  - Global Feature Imp.      │
│  - Site Rankings    │  - Recruitment Short│ - Local Waterfall Plots    │
│  - Milestone Trends │  - Patient SAE Risk│  - Clinical Explanations    │
├─────────────────────┴────────────────────┴─────────────────────────────┤
│ 4. FEDERATED LEARNING SIMULATION                                       │
│  - Multi-Site Local Client Partitioning (AIIA, AIIMS, KEM, etc.)       │
│  - Federated Averaging (FedAvg) Parameter Aggregation                  │
│  - Centralized vs Privacy-Preserved Baseline Benchmark                 │
└────────────────────────────────────────────────────────────────────────┘
```

1. **Digital Twin**: Live calculation of recruitment velocity, visit completion ratios, deviation densities, and a composite 0–100 Trial Health Index with milestone trajectory modeling.
2. **Early Risk Prediction**: Machine learning pipelines predicting study delay, enrollment shortfalls, and patient-level adverse safety signals.
3. **Explainable AI (SHAP)**: Extraction of feature contributions translated into calibrated, human-readable clinical statements.
4. **Federated Learning**: Local multi-client simulation enabling collaborative model training across persistent hospital sites without centralized data pooling.

---

## 3. Architecture Evolution: From Loose Notebooks to Modular Package

### Initial Repository State
- Disconnected Jupyter notebooks (`01_data_exploration.ipynb` to `04_safety_signal_detection.ipynb`).
- Notebook 05 (`05_explainable_ai.ipynb`) was 0 bytes on disk due to an unsaved session.
- Synthetic generator created trial-coupled site IDs (`TRIAL_0001_SITE_01`), preventing realistic multi-trial site analysis and federated learning.
- Target leakage existed in trial delay and recruitment shortfall synthetic labeling formulas.
- `patient_risk.csv` was omitted from data validation.
- No modular Python package or REST API for backend integration.

### Final Architecture
- **Centralized Settings & Configuration** (`ai_engine/config/settings.py`).
- **Persistent Multi-Site Data Architecture** (`ai_engine/src/data_generation/multi_site_generator.py`).
- **Comprehensive Validation Suite** (`ai_engine/src/data_generation/validator.py`) validating all 7 datasets.
- **Dual-Engine Database Layer** (`ai_engine/config/schema.sql`, `seed_data.sql`, `ai_engine/src/database/db_service.py`) supporting both production MySQL and local SQLite fallback.
- **Modular AI Subpackages**:
  - `ai_engine.src.preprocessing` (Strict type & bounds validation)
  - `ai_engine.src.prediction` (Trained pipeline inference)
  - `ai_engine.src.risk_scoring` (Consistent 0–100 scaling & tiers)
  - `ai_engine.src.explainability` (Cached SHAP explainers)
  - `ai_engine.src.digital_twin` (Live KPIs & What-If simulation)
  - `ai_engine.src.federated` (Multi-site FedAvg simulation)
- **FastAPI REST API** (`ai_engine/api/main.py`) exposing production endpoints.
- **Interactive Live Demonstration CLI** (`ai_engine/demonstrate.py`).

---

## 4. Synthetic Data Rationale

Genuine patient health records and clinical trial operational logs are protected under strict international regulatory frameworks (ICH-GCP, HIPAA, India's Digital Personal Data Protection Act). For research prototype development, technical validation, and demonstration, synthetic datasets are standard practice.

In AyuTrack, all data is generated mathematically using clinical domain assumptions:
- **Reproducibility**: Governed by a fixed random seed (`RANDOM_SEED = 42`).
- **Provenance**: Labeled with metadata (`is_synthetic = True`, `data_source = "AyuTrack CTMS Synthetic Engine"`, `generator_version = "2.1.0"`).
- **Temporal Validity**: Prediction dates strictly precede the future outcome window for safety events.

> **Regulatory & Ethical Notice**: All datasets and predictions in this system are synthetic and intended for technical prototyping and expert review. They have not been clinically validated and must not be used for diagnosis, patient treatment, or autonomous regulatory decisions.
