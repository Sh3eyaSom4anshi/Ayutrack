# AyuTrack / AIIA CTMS — ML Model Evaluation Report

**Audit Date**: December 4, 2026  
**All metrics below were directly observed from saved artifacts and live evaluation runs on disk.**

---

## 1. Trial Delay Prediction (`trial_delay_model.pkl`)
- **Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(min_samples_split=10, random_state=42)`
- **Features (6)**: `recruitment_rate`, `number_of_sites`, `mean_site_activation_delay`, `protocol_deviations`, `visit_completion_rate`, `overdue_visits`
- **v1 Notebook Test Set (`02_trial_delay_model.ipynb`, N=60)**: Accuracy `0.8500`, Precision `0.8000`, Recall `0.8333`, F1 `0.8163`, ROC-AUC `0.9491`.
- **Full `synthetic_v1_backup/trials.csv` (N=300)**: Accuracy `0.9700`, Precision `0.9587`, Recall `0.9667`, F1 `0.9627`, ROC-AUC `0.9966`, PR-AUC `0.9951`, CM `[[175, 5], [4, 116]]`.
- **Evaluated on `synthetic/trials.csv` (v2.1, N=300)**: Accuracy `0.6133`, Precision `1.0000`, **Recall `0.0333`**, **F1 `0.0645`**, ROC-AUC `0.8464`, PR-AUC `0.7916`, CM `[[180, 0], [116, 4]]`.
- **Audit Finding**: Severe threshold shift on v2.1 data because v2.1 persistent sites have higher baseline quality; additionally, v1 labels suffer from synthetic linear formula leakage. **Requires retraining on v2.1+ or real trial data.**

---

## 2. Recruitment Shortfall Prediction (`recruitment_shortfall_model.pkl`)
- **Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(learning_rate=0.05, max_depth=1, n_estimators=200, random_state=42)`
- **Features (3)**: `recruitment_rate`, `number_of_sites`, `mean_site_activation_delay`
- **v1 Notebook Test Set (`03_recruitment_model.ipynb`, N=60)**: Accuracy `0.9833`, Precision `1.0000`, Recall `0.9524`, F1 `0.9756`.
- **Full `synthetic_v1_backup/trials.csv` (N=300)**: Accuracy `0.9633`, Precision `0.9700`, Recall `0.9238`, F1 `0.9463`, ROC-AUC `0.9947`, PR-AUC `0.9912`, CM `[[192, 3], [8, 97]]`.
- **Evaluated on `synthetic/trials.csv` (v2.1, N=300)**: Accuracy `0.6567`, Precision `1.0000`, **Recall `0.0190`**, **F1 `0.0374`**, ROC-AUC `0.7642`, PR-AUC `0.6344`, CM `[[195, 0], [103, 2]]`.
- **Audit Finding**: Extreme synthetic rule leakage in v1 (`recruitment_rate` drives 75% of target formula) plus threshold collapse on v2.1 data. **Requires early-velocity feature redesign and retraining.**

---

## 3. Patient Future SAE Risk Detection (v1 vs. v3 Comparison)

### A. Legacy v1 Model (`safety_signal_model.pkl`, 7 Features)
- **Pipeline**: `SimpleImputer(median)` $\to$ `StandardScaler()` $\to$ `LogisticRegression(C=0.01, class_weight='balanced', max_iter=1000)`
- **v1 Notebook Test Set (`04_safety_signal_detection.ipynb`)**: Accuracy `0.5372`, Precision `0.0663`, Recall `0.6246`, F1 `0.1198`, ROC-AUC `0.5959`.
- **Evaluated on v2.1 `patient_risk.csv` (N=40,438)**: Accuracy `0.5141`, Precision `0.0656`, Recall `0.6262`, F1 `0.1188`, ROC-AUC `0.5858`, PR-AUC `0.0694`, CM `[[19463, 18859], [791, 1325]]`.

### B. Enhanced v3 Evaluation on Time-Aware, Patient- & Trial-Disjoint Test Split (`synthetic_v3/patient_risk_v3.csv`, N_train=32,512, N_test=7,926, `6.89%` SAE prevalence, `0` overlap)

| Model | Features | Accuracy | Precision | Recall | F1 | ROC-AUC | PR-AUC | Brier | Confusion Matrix `[[TN, FP], [FN, TP]]` |
|---|---|---|---|---|---|---|---|---|---|
| Existing v1 `.pkl` | 7 | 0.5346 | 0.0917 | 0.6465 | 0.1606 | 0.6189 | 0.1042 | 0.2453 | `[[3884, 3496], [193, 353]]` |
| Retrained Baseline LR | 7 | 0.5568 | 0.0952 | 0.6392 | 0.1658 | 0.6206 | 0.1090 | 0.2443 | `[[4064, 3316], [197, 349]]` |
| **Selected Enhanced LR (`safety_signal_v3_model.pkl`)** | **18** | 0.5845 | 0.1050 | **0.6685** | 0.1815 | **0.6704** | **0.1370** | 0.2347 | `[[4268, 3112], [181, 365]]` |
| Enhanced RandomForest (Balanced) | 18 | 0.6922 | 0.1194 | 0.5440 | **0.1958** | **0.6737** | 0.1343 | 0.2240 | `[[5189, 2191], [249, 297]]` |
| Enhanced GradientBoosting (Unweighted) | 18 | **0.9311** | **0.0000** | **0.0000** | **0.0000** | **0.6740** | 0.1344 | 0.0624 | `[[7380, 0], [546, 0]]` |
| Enhanced GradientBoosting (Balanced) | 18 | 0.6554 | 0.1138 | 0.5897 | 0.1908 | 0.6701 | 0.1368 | 0.2263 | `[[4873, 2507], [224, 322]]` |

- **Critical Insight**: Unweighted GradientBoosting illustrates why accuracy cannot be used on imbalanced clinical data (`93.11%` accuracy with `0.0000` Recall—missing all `546` SAEs).

---

## 4. Federated Learning Local Simulation (`ai_engine/src/federated/simulation.py`)
- **Setup**: 5 persistent sites (`SITE_001`–`SITE_005`, `12,452` train / `3,112` test records), 5 communication rounds, balanced `SGDClassifier` via `partial_fit`.
- **Centralized Balanced Baseline**: ROC-AUC `0.5561`, PR-AUC `0.0615`, Accuracy `0.4981`, Precision `0.0578`, Recall `0.5974`, F1 `0.1054`, CM `[[1458, 1500], [62, 92]]`.
- **Federated Balanced Global Model (Round 5)**: ROC-AUC `0.5536` (`99.55%` retention), PR-AUC `0.0627`, Accuracy `0.5350`, Precision `0.0587`, Recall `0.5584`, F1 `0.1062`, CM `[[1579, 1379], [68, 86]]`.
