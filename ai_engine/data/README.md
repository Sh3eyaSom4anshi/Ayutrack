# AyuTrack Synthetic Datasets (`ai_engine/data/`)

> **DISCLAIMER**: All datasets in this directory are **100% synthetic and fictional** (`is_synthetic = True`, `RANDOM_SEED = 42`). No real patient records, clinical trial identities, or proprietary medicinal compositions are included.

## Included Datasets
- **`synthetic/` (v2.1.0)**: Multi-site synthetic dataset (`300` trials, `15` persistent research hospitals, `1,371` trial-site links, `63,358` participants, `113,451` visits, `38,820` safety events, `40,438` patient risk rows) + `dataset_manifest.json`.
- **`synthetic_v3/` (v3.0.0)**: Extended clinical dataset adding `investigational_products.csv` (`10`), `formulation_ingredients.csv` (`20`), `treatment_arms.csv` (`600`), `patient_treatment_exposure.csv` (`48,429`), `concomitant_medications.csv` (`32,954`), `adverse_events_v3.csv` (`46,117`), `causality_assessments.csv` (`46,117`, `is_simulated_causality=True`), `patient_risk_v3.csv` (`40,438`), `data_quality_test_cases.csv` (`8`), `dataset_manifest_v3.json`, and `validation_report_v3.json`.
- **`processed/`**: `eda_summary.csv` and `trial_delay_predictions.csv`.

## Intentionally Excluded from Git (via `.gitignore`)
- `synthetic_v1_backup/`: Superseded v1 duplicate CSVs (~23 MB) kept locally as backup only.
- `ayutrack_local.db`: Generated local SQLite demo database (recreated cleanly via `python ai_engine/src/database/db_service.py`).
- `data.zip` and `data (2).zip`: Redundant compressed archives of the CSVs above.
