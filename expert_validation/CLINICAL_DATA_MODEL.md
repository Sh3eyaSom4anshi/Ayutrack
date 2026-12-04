# AyuTrack / AIIA CTMS — Clinical Data Model (v3.0 Extension)

## 1. Purpose of the Clinical Data Extension

Clinical trial safety surveillance cannot be interpreted without knowing **what investigational medicine or Ayurveda formulation** a participant received, **how much** was administered, **for how long**, **what concomitant therapies** were active, and **how an investigator assessed causality**.

This extension preserves all existing v2.1 CTMS tables (`research_sites`, `clinical_trials`, `trial_sites`, `participants`, `visits`, `protocol_deviations`, `compliance_tasks`, `ai_predictions`, `digital_twin_snapshots`, `federated_experiments`, `federated_client_metrics`, `audit_logs`) and adds structured clinical pharmacology and pharmacovigilance entities.

---

## 2. Entity-Relationship Overview

```
clinical_trials (1) ──────────< treatment_arms (N) >──────── (1) investigational_products
       │                              │                                    │
       │                              │                                    │ (1)
       ▼                              ▼                                    ▼
participants (N) ─────< patient_treatment_exposure (N)        formulation_ingredients (N)
       │                              │
       ├──< concomitant_medications   │ (optional link)
       │                              ▼
       └──< adverse_events (N) ───────┴──< adverse_event_causality_assessments (N)
```

---

## 3. Core Clinical Entities & Key Fields

### A. `investigational_products`
Represents the medicinal product or formulation under study (separate from individual ingredients and patient exposure).
- **PK**: `product_id`
- **Fields**: `product_name`, `formulation_name`, `formulation_type` (e.g., `Kwatha`, `Churna`, `Vati/Tablet`, `Capsule`, `Ghrita`, `Placebo`, `Unknown`), `composition_summary`, `manufacturer`, `product_batch_number`, `product_category`, `product_description`, `is_synthetic`.
- *Note*: Synthetic prototypes mark unknown compositions explicitly as `"Unknown"` or `"Not provided"` rather than inventing real proprietary medical formulas.

### B. `formulation_ingredients`
Supports polyherbal and multi-ingredient Ayurveda formulations where a single product contains multiple botanical or mineral constituents with distinct quantities.
- **PK**: `ingredient_record_id` | **FK**: `product_id -> investigational_products.product_id`
- **Fields**: `ingredient_name`, `botanical_or_chemical_name`, `part_used`, `ingredient_quantity`, `quantity_unit`, `is_active_constituent`, `is_synthetic`.

### C. `treatment_arms`
Links a clinical trial to its planned interventional arms (investigational arm, active comparator, or placebo).
- **PK**: `treatment_arm_id` | **FKs**: `trial_id -> clinical_trials.trial_id`, `investigational_product_id -> investigational_products.product_id`
- **Fields**: `arm_name`, `intervention_type`, `planned_dose`, `dose_unit`, `administration_route`, `frequency`, `planned_duration_days`, `control_or_comparator_indicator`.

### D. `patient_treatment_exposure`
Captures what was **actually administered** to an enrolled participant over time, including interruptions and dose modifications.
- **PK**: `exposure_id` | **FKs**: `participant_id`, `trial_id`, `treatment_arm_id`, `investigational_product_id`
- **Fields**: `actual_dose`, `dose_unit`, `frequency`, `route`, `treatment_start_date`, `treatment_end_date`, `interruption_date`, `dose_modification`, `adherence_status`, `exposure_status`.
- **Constraints**: `treatment_end_date >= treatment_start_date` (when both present); `treatment_start_date >= enrollment_date`.

### E. `concomitant_medications`
Replaces coarse binary medication indicators with structured co-medication records.
- **PK**: `medication_id` | **FKs**: `participant_id`, `trial_id`
- **Fields**: `medication_name`, `formulation`, `dose`, `frequency`, `route`, `start_date`, `end_date`, `indication`.

### F. `adverse_events` (Extended)
Captures structured clinical safety events without embedding investigator causality directly inside event intake.
- **PK**: `event_id` (also exposed as `adverse_event_id` in v3 CSVs) | **FKs**: `trial_id`, `site_id`, `participant_id`, optional `investigational_product_exposure_id`
- **Fields**: `event_type` / `event_term`, `event_description`, `event_date` / `onset_date`, `end_date`, `severity`, `seriousness`, `expectedness`, `is_serious` / `SAE_indicator`, `outcome`, `action_taken`, `treatment_interruption`, `hospitalization_indicator`, `reporting_date`, `reporting_deadline`, `reporting_status`.

### G. `adverse_event_causality_assessments` (Strictly Separate)
Stores clinical causality judgments separately from raw AE capture and completely independent of automated ML predictions.
- **PK**: `assessment_id` | **FKs**: `adverse_event_id -> adverse_events.event_id`, `suspected_product_id -> investigational_products.product_id`
- **Fields**: `assessed_by_role`, `causality_category` (`Related`, `Possibly related`, `Unlikely related`, `Unrelated`, `Unassessable`, `Not yet assessed`), `causality_rationale`, `assessment_date`, `assessment_method` (`WHO-UMC`, `Naranjo`, `Clinical_Judgment`, `Pending`), `assessment_status`, `is_simulated_causality`.

---

## 4. Governance & Clinical Separation Rules

1. **No Automated Causality Assignment**: The ML engine predicts statistical future SAE risk for safety monitoring; it **never** assigns `Related` or `Unrelated` causality labels.
2. **Simulated Provenance**: Every synthetic causality row carries `is_simulated_causality = TRUE` and `is_synthetic = TRUE` so it is never mistaken for an investigator-confirmed medical determination.
3. **Prediction-Time Strictness**: Any exposure, dose modification, interruption, or concomitant medication starting *after* `prediction_date` is strictly excluded from model feature extraction.
