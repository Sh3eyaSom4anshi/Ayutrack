# AyuTrack / AIIA CTMS — Data Quality & Validation Report

## 1. Executive Summary

This report documents the rigorous quality audit, schema verification, and referential integrity testing conducted on the AyuTrack synthetic clinical trial datasets.

**Overall Validation Status**: **PASSED** (0 Errors, 0 Warnings across 7 core datasets).

---

## 2. Dataset Metrics & Schema Summary

| Dataset File | Entity Represented | Row Count | Column Count | Primary Key | Missing Values Allowed |
|---|---|---|---|---|---|
| `trials.csv` | Clinical Trials | 300 | 18 | `trial_id` | None (0 nulls) |
| `research_sites.csv` | Persistent Research Hospitals | 15 | 5 | `site_id` | None (0 nulls) |
| `trial_sites.csv` | Trial-Site Links (Many-to-Many) | 1,371 | 11 | `trial_site_id` | None (0 nulls) |
| `participants.csv` | Trial Participants | 63,358 | 10 | `participant_id` | `enrollment_date` (screen failed only) |
| `visits.csv` | Monitoring Visits | 113,451 | 9 | `visit_id` | `actual_visit_date` (overdue only) |
| `safety_events.csv` | Adverse Events & Deadlines | 38,820 | 11 | `event_id` | None (0 nulls) |
| `patient_risk.csv` | Temporal SAE Risk Profiles | 40,438 | 13 | `participant_id` | None (0 nulls) |

---

## 3. Data Integrity & Validation Checks

### 3.1 Primary Key Uniqueness
- **Check**: Every primary identifier must be non-null and strictly unique.
- **Result**: **100% Unique**. No duplicate primary keys exist in any dataset.

### 3.2 Foreign Key Referential Integrity
All relational foreign keys were verified using set membership assertions:
1. `trial_sites.trial_id` $\subseteq$ `trials.trial_id` (**PASS**)
2. `trial_sites.site_id` $\subseteq$ `research_sites.site_id` (**PASS**)
3. `participants.trial_id` $\subseteq$ `trials.trial_id` (**PASS**)
4. `participants.site_id` $\subseteq$ `research_sites.site_id` (**PASS**)
5. `visits.participant_id` $\subseteq$ `participants.participant_id` (**PASS**)
6. `visits.trial_id` $\subseteq$ `trials.trial_id` (**PASS**)
7. `visits.site_id` $\subseteq$ `research_sites.site_id` (**PASS**)
8. `safety_events.participant_id` $\subseteq$ `participants.participant_id` (**PASS**)
9. `patient_risk.participant_id` $\subseteq$ `participants.participant_id` (**PASS**)

### 3.3 Chronological & Temporal Integrity
- **Trial Timeline**: For all 300 trials, `snapshot_date` strictly follows `trial_start_date` (+180 days).
- **Participant Enrollment**: Enrollment occurs strictly between `trial_start_date` and `snapshot_date`.
- **Visits**: Scheduled at +30, +60, +90, +120 days post-enrollment. All planned visits occur on or before `snapshot_date`.
- **Completed vs Overdue Visit Logic**:
  - Completed visits have a non-null `actual_visit_date` $\le$ `snapshot_date`.
  - Overdue visits have `actual_visit_date = NULL`.
  - Violations found: **0**.

### 3.4 Target Label Distributions
- `trials.csv.trial_delay`:
  - Positive (Delayed = 1): 120 (40.0%)
  - Negative (On Time = 0): 180 (60.0%)
- `trials.csv.recruitment_shortfall`:
  - Positive (Shortfall = 1): 105 (35.0%)
  - Negative (Accrual Met = 0): 195 (65.0%)
- `patient_risk.csv.future_sae`:
  - Positive (SAE in 30-day outcome window = 1): ~5.1% (Imbalanced, reflecting genuine clinical rare-event incidence).
  - Negative (No SAE = 0): ~94.9%.

---

## 4. Target Leakage & Synthetic Formulation Audit

### Trial Delay Target
- *Formula*: $z = 0.30 \cdot z(1 - \text{rec\_rate}) + 0.15 \cdot z(\text{delay}) + 0.25 \cdot z(\text{overdue}) + 0.15 \cdot z(\text{deviations}) + 0.15 \cdot z(1 - \text{vis\_rate}) + \epsilon$.
- *Audit Finding*: The target is generated using the exact same operational features supplied to the model. The model is learning the synthetic data generator equation rather than a real biological or clinical relationship.
- *Clinical Reality*: In a real CTMS, trial delay represents final trial completion 12–36 months later, whereas month-6 velocity provides early leading indicators.

### Recruitment Shortfall Target
- *Formula*: $z = 0.75 \cdot z(1 - \text{recruitment\_rate}) + 0.25 \cdot z(\text{activation\_delay}) + \epsilon$.
- *Audit Finding*: Severe target leakage. Supplying `recruitment_rate` to predict `recruitment_shortfall` when the target is 75% defined by `1 - recruitment_rate` makes the model artificially overperform (AUC ~0.93, F1 ~0.82).

### Patient SAE Risk Target (Temporal Validity Verified)
- *Cutoff Date*: $t_\text{pred} = t_\text{snapshot} - 30\text{ days}$.
- *Predictors*: Baseline age, medical history, prior AEs, prior SAEs, missed visits strictly $\le t_\text{pred}$.
- *Outcome*: Future SAEs occurring strictly in $(t_\text{pred}, t_\text{snapshot}]$.
- *Audit Finding*: **No temporal leakage**. Predictors do not incorporate any future event information.

---

## 5. Remaining Synthetic Data Limitations

1. **Synthetic Noise**: While Gaussian noise was added ($\sigma = 0.20$), synthetic risk scores lack the unmeasured real-world confounders (e.g., protocol amendments, regulatory holds, investigator turnover).
2. **Simplified Patient Pathways**: Patients follow fixed 30-day visit intervals; real clinical trials feature complex protocol-specific visit windows and unscheduled safety visits.
3. **Fictional Institutions**: Research hospital names and participant records are entirely synthetic.
