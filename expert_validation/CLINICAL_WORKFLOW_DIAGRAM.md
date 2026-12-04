# AyuTrack / AIIA CTMS — Clinical & AI End-to-End Workflow Diagram

## 1. Full Clinical Trial Data & AI Decision-Support Flow

```mermaid
flowchart TD
    A["1. Trial Registration<br/>(clinical_trials, research_sites, trial_sites)"] --> B["2. Trial Intervention & Investigational Product Definition<br/>(investigational_products, formulation_ingredients, treatment_arms)"]
    B --> C["3. Participant Enrolment & Randomization<br/>(participants: demographics, baseline medical_history_score)"]
    C --> D["4. Treatment Assignment & Patient Treatment Exposure<br/>(patient_treatment_exposure: dose, route, start/end, modifications)"]
    D --> E["5. Monitoring Visits & Concomitant Medications<br/>(visits, concomitant_medications)"]
    E --> F["6. Structured Adverse Event Recording<br/>(adverse_events: onset, severity, seriousness, reporting deadlines)"]
    F --> G["7. Investigator Causality Assessment [HUMAN CLINICAL DECISION]<br/>(adverse_event_causality_assessments: WHO-UMC / Naranjo / Pending)"]

    E --> H["8. Strict Prediction-Time Feature Extraction <= prediction_date<br/>(Excludes future AEs, post-cutoff exposures, and causality labels)"]
    F --> H
    H --> I["9. Future 30-Day SAE Risk Prediction [AUTOMATED SUPPORT]<br/>(safety_signal_v3_model.pkl -> risk_score 0-100 & category)"]
    I --> J["10. SHAP Feature Attribution Explanation<br/>(Top positive & negative risk-pushing factors)"]
    J --> K["11. Clinical Expert & Safety Officer Review<br/>(Proactive follow-up; human retains sole clinical authority)"]
    G --> K
```

---

## 2. Separation of Automated Risk Monitoring vs. Investigator Authority

| Activity | Automated AI Engine | Clinical Investigator / Safety Officer |
|---|---|---|
| Historical feature assembly ($\le t_\text{pred}$) | **Yes** (automated extraction) | Verifies data quality |
| Future 30-day SAE statistical risk score | **Yes** (decision-support estimate) | Reviews flagged participants |
| SHAP feature attribution explanation | **Yes** (explains model inputs) | Interprets clinical context |
| Adverse event seriousness / medical grading | Assists deadline tracking | **Sole authority** |
| **Drug-Event Causality Determination** | **PROHIBITED** | **Sole authority** |
| **Dose modification / patient treatment change** | **PROHIBITED** | **Sole authority** |
