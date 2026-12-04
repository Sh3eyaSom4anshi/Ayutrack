# AyuTrack / AIIA CTMS — Synthetic Data Generation Methodology

## 1. Overview & Objectives

In clinical trial technology development, acquiring genuine patient and multi-centre operational data is constrained by strict statutory data-protection laws (HIPAA, ICH-GCP E6(R2), India's DPDP Act 2023).

The **AyuTrack Synthetic Clinical Trial Data Engine** generates realistic, multi-level clinical trial records. Version 2.1.0 introduces a **persistent multi-site network architecture**, enabling multi-trial hospital representation, site capacity benchmarking, and decentralized Federated Learning simulations.

---

## 2. Generation Architecture & Parameters

- **Random Seed**: `RANDOM_SEED = 42` (ensuring 100% mathematical reproducibility).
- **Generator Version**: `v2.1.0`.
- **Base Timeline Anchor**: `2026-01-01`.
- **Volume**:
  - 300 Clinical Trials (`TRIAL_0001` – `TRIAL_0300`)
  - 15 Persistent Research Hospitals (`SITE_001` – `SITE_015`)
  - 1,371 Trial-Site Many-to-Many Relationships (`TS_TRIAL_xxxx_SITE_xxx`)
  - 63,358 Participants
  - 113,451 Longitudinal Monitoring Visits
  - 38,820 Adverse Event Records
  - 40,438 Patient-Level SAE Risk Profiles

---

## 3. Mathematical Models & Statistical Distributions

### 3.1 Persistent Research Sites Network
A persistent pool of 15 fictional research hospitals represents leading Indian clinical trial institutions (such as AIIA New Delhi, AIIMS New Delhi, KEM Mumbai, Tata Memorial Centre, PGIMER Chandigarh).
- **Site Baseline Quality** $Q_\text{site} \sim \text{Uniform}(0.70, 0.95)$.
- **Trial-Specific Site Quality**:
  $$Q_{ts} = \text{clip}(Q_\text{site} + \mathcal{N}(0, 0.05), 0.45, 0.98)$$
- **Site Activation Startup Delay**: $D_\text{act} \sim \text{DiscreteUniform}(0, 45\text{ days})$.
- **Site Protocol Deviations**: Modeled via Poisson process inversely proportional to site quality:
  $$\lambda_\text{dev} = 1.0 + (1.0 - Q_{ts}) \cdot 5.0, \quad \text{Deviations} \sim \text{Poisson}(\lambda_\text{dev})$$

### 3.2 Participant Enrollment & Compliance
For each trial site with planned accrual $N_\text{plan} \sim \text{DiscreteUniform}(30, 65)$:
- **Enrollment Probability**:
  $$P_\text{enroll} = \text{clip}(Q_{ts} - D_\text{act} \cdot 0.003, 0.15, 0.95)$$
- **Demographics**:
  - Participant Age: $\sim \text{DiscreteUniform}(18, 75)$
  - Medical History Comorbidity Score: $\sim \text{DiscreteUniform}(0, 5)$
  - High-Risk Medication Indicator: $\sim \text{Bernoulli}(p = 0.35)$

### 3.3 Monitoring Visit Adherence
Visits are scheduled at days 30, 60, 90, 120 post-enrollment:
- **Completion Probability**:
  $$P_\text{visit} = \text{clip}(0.92 - (1.0 - Q_{ts}) \cdot 0.35, 0.40, 0.98)$$
- Completed visits record an actual completion date with delay $\sim \text{DiscreteUniform}(0, 7\text{ days})$.
- Overdue visits record `actual_visit_date = NULL`.

### 3.4 Adverse Events & Regulatory Deadlines (TrialGuard Reference)
- Total participant adverse events: $\sim \text{Poisson}(\lambda = 0.80)$.
- **Serious Adverse Event (SAE) Probability**:
  $$P_\text{SAE} = \text{clip}\left(0.04 + \frac{\text{Age} - 18}{57} \cdot 0.07 + \text{MedHist} \cdot 0.012 + \text{MedRisk} \cdot 0.06, 0.04, 0.30\right)$$
- Any event with severity = `"Severe"` is automatically classified as serious.
- **Reporting Deadlines**:
  - Severe / Fatal SAEs: $t_\text{event} + 7\text{ days}$ (Expedited statutory reporting).
  - Other SAEs: $t_\text{event} + 15\text{ days}$.
  - Non-serious AEs: $t_\text{event} + 30\text{ days}$.

---

## 4. Target Label Generation & Leakage Analysis

### 4.1 Trial Delay (`trial_delay`)
- **Target Rate**: 40.0% delayed trials.
- **Formula**:
  $$R_\text{delay} = 0.30 \cdot z(1 - r_\text{rec}) + 0.15 \cdot z(d_\text{act}) + 0.25 \cdot z(v_\text{overdue}) + 0.15 \cdot z(n_\text{dev}) + 0.15 \cdot z(1 - r_\text{vis}) + \mathcal{N}(0, 0.20)$$
- **Top 40%** assigned `trial_delay = 1`.
- **Leakage Analysis**: The features supplied to the Gradient Boosting model are the exact 5 variables composing the target risk score. The machine learning model learns the synthetic mathematical rule rather than an unmeasured operational dynamic. In real CTMS operations, trial delay reflects multi-year study closure, making early month-6 metrics predictive rather than tautological.

### 4.2 Recruitment Shortfall (`recruitment_shortfall`)
- **Target Rate**: 35.0% shortfall trials.
- **Formula**:
  $$R_\text{recruit} = 0.75 \cdot z(1 - r_\text{rec}) + 0.25 \cdot z(d_\text{act}) + \mathcal{N}(0, 0.20)$$
- **Leakage Analysis**: Severe target leakage. Supplying `recruitment_rate` to predict a target that is 75% defined by `1 - recruitment_rate` creates an artificial classification problem. In production clinical research, recruitment shortfall models must use early 30-day screening velocity and therapeutic area rather than contemporaneous accrual ratios.

### 4.3 Future Patient SAE (`future_sae`)
- **Strict Temporal Separation**:
  - Prediction Date: $t_\text{pred} = t_\text{snapshot} - 30\text{ days}$.
  - Feature Lookback Window: $[t_\text{enrollment}, t_\text{pred}]$.
  - Future Outcome Window: $(t_\text{pred}, t_\text{snapshot}]$.
- **Leakage Analysis**: **Zero temporal leakage**. Historical features contain only information logged on or before $t_\text{pred}$. The target records whether an SAE occurred strictly within the prospective 30-day outcome window.

---

## 5. How to Reproduce

Execute the multi-site generator script:
```powershell
$env:PYTHONPATH="."
python ai_engine/src/data_generation/multi_site_generator.py
```
This regenerates all 7 CSV files into `ai_engine/data/synthetic/` and writes `dataset_manifest.json`.
