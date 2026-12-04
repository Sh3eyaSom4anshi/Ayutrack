# AyuTrack / AIIA CTMS — Final Expert Validation Summary

## Purpose of This Package
This `expert_validation/` folder provides clinical researchers, Ayurveda physicians, pharmacologists, and biostatisticians with a transparent, inspectable, and testable review package for the AyuTrack AI-enabled CTMS prototype.

## Key Enhancements Completed in v3.0
1. **Medicine & Treatment Exposure Data Model**: Added structured tables and CSVs for `investigational_products`, `formulation_ingredients`, `treatment_arms`, `patient_treatment_exposure`, and `concomitant_medications`.
2. **Structured Adverse Events & Separate Causality**: Extended adverse event records with `event_description`, `end_date`, `seriousness`, `expectedness`, `action_taken`, `treatment_interruption`, `hospitalization_indicator`, `reporting_date`, and `investigational_product_exposure_id`, while isolating clinical causality in `adverse_event_causality_assessments`.
3. **Leak-Free Exposure-Aware Future SAE Pipeline**: Evaluated on a time-aware, patient-disjoint, trial-disjoint split (`N = 7,926` test records), improving ROC-AUC from `0.6189` (v1 baseline) to `0.6704` (`safety_signal_v3_model.pkl`) with `66.85%` Recall and `0.1370` PR-AUC.
4. **Pipeline-Consistent SHAP Explanations**: Added `ColumnTransformer`-safe probability-space SHAP attributions mapped back to original clinical feature names.
5. **Curated Excel Review Workbooks & Clinical Word Forms**: Built 8 Excel workbooks (`SAMPLE_CLINICAL_RECORDS.xlsx`, 3 dictionaries, 3 case-study/example books, `DATA_QUALITY_ISSUES.xlsx`) and updated Word evaluation forms.
