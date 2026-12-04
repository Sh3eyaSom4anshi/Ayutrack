# AyuTrack / AIIA CTMS — Model Evaluation Report (v3.0 Comparison)

*(Preserves original `MODEL_EVALUATION_REPORT.md` untouched and provides exact measured metrics across v1, v2.1, and v3.0 pipelines.)*

---

## 1. Evaluation Split & Leakage Prevention (`patient_risk_v3.csv`)

- **Split Type**: Time-Aware, Participant-Disjoint, Trial-Disjoint (`prediction_date <= 2026-10-16` vs `> 2026-10-16`)
- **Training Set**: `32,512` participants (`6.50%` future SAE prevalence)
- **Held-Out Test Set**: `7,926` participants (`6.89%` future SAE prevalence; `546` positive cases, `7,380` negative cases)
- **Participant Overlap**: `0` | **Trial Overlap**: `0`

---

## 2. Patient Future SAE Model Comparison (Measured on Held-Out Test Set, N = 7,926)

| Model | Features | Accuracy | Precision | Recall | F1 Score | ROC-AUC | PR-AUC | Brier Score | Confusion Matrix `[[TN, FP], [FN, TP]]` |
|---|---|---|---|---|---|---|---|---|---|
| **Existing v1 Model** (`safety_signal_model.pkl`) | 7 Baseline | 0.5346 | 0.0917 | 0.6465 | 0.1606 | 0.6189 | 0.1042 | 0.2453 | `[[3884, 3496], [193, 353]]` |
| **Retrained Baseline LR** (`class_weight='balanced'`) | 7 Baseline | 0.5568 | 0.0952 | 0.6392 | 0.1658 | 0.6206 | 0.1090 | 0.2443 | `[[4064, 3316], [197, 349]]` |
| **Enhanced LR (Selected v3)** (`safety_signal_v3_model.pkl`) | 18 Exposure-Aware | 0.5845 | 0.1050 | **0.6685** | 0.1815 | **0.6704** | **0.1370** | 0.2347 | `[[4268, 3112], [181, 365]]` |
| **Enhanced RandomForest** (`class_weight='balanced'`) | 18 Exposure-Aware | 0.6922 | 0.1194 | 0.5440 | **0.1958** | **0.6737** | 0.1343 | 0.2240 | `[[5189, 2191], [249, 297]]` |
| **Enhanced GradientBoosting (Unweighted)** | 18 Exposure-Aware | **0.9311** | **0.0000** | **0.0000** | **0.0000** | **0.6740** | 0.1344 | 0.0624 | `[[7380, 0], [546, 0]]` |
| **Enhanced GradientBoosting (Balanced)** | 18 Exposure-Aware | 0.6554 | 0.1138 | 0.5897 | 0.1908 | 0.6701 | 0.1368 | 0.2263 | `[[4873, 2507], [224, 322]]` |

### Key Analytical Takeaways
1. **Exposure-Aware Improvement**: Adding prediction-time treatment exposure, duration, product category, formulation type, and concomitant medication features improved **ROC-AUC from 0.6189 to 0.6704 (+0.0515)**, **PR-AUC from 0.1042 to 0.1370 (+0.0328)**, and **Recall from 0.6465 to 0.6685** on the selected balanced logistic pipeline.
2. **Why Accuracy Alone Fails**: Unweighted Gradient Boosting achieved **93.11% accuracy** simply by predicting zero positive SAEs (`Recall = 0.0000`, missing all 546 future SAEs). Balancing class weights is mandatory for safety surveillance.
3. **Calibration Note**: Class weighting (`class_weight='balanced'`) improves recall at the cost of shifted raw probabilities (`Brier = 0.2347`), meaning `predicted_probability` reflects relative risk ranking rather than calibrated absolute clinical incidence.

---

## 3. Trial-Level Models (Baseline v1 Audits vs. v2.1 Distribution Shift)

| Model | Notebook v1 Test Metrics | v1 `.pkl` Evaluated Directly on v2.1 (N=300) | Audit Notes |
|---|---|---|---|
| **Trial Delay** (`trial_delay_model.pkl`) | Acc 0.85, Prec 0.80, Rec 0.8333, F1 0.8163, AUC 0.9491 | Acc 0.6133, Prec 1.00, **Rec 0.0333**, F1 0.0645, AUC 0.8464 | Synthetic linear target formula; threshold shift when site quality increased in v2.1 |
| **Recruitment Shortfall** (`recruitment_shortfall_model.pkl`) | Acc 0.9833, Prec 1.00, Rec 0.9524, F1 0.9756 | Acc 0.6567, Prec 1.00, **Rec 0.0190**, F1 0.0374, AUC 0.7642 | High v1 score driven by synthetic rule leakage (`recruitment_rate` = 75% weight) |
