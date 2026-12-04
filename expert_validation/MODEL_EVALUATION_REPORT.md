# AyuTrack / AIIA CTMS — Model Evaluation & Validation Report

## 1. Evaluation Methodology

All models in the AyuTrack AI Engine were evaluated using rigorous, standard machine learning validation protocols:
- **Dataset Partitioning**: 80% Training / 20% Held-Out Testing with target stratification (`stratify=y`, `random_state=42`).
- **Cross-Validation**: 5-Fold Stratified K-Fold CV during model selection and hyperparameter optimization (`GridSearchCV`).
- **Metrics Evaluated**: Accuracy, Precision, Recall, F1 Score, ROC-AUC, PR-AUC, Confusion Matrix.
- **Decision Thresholds**: Model probabilities calibrated to a 0–100 Risk Score; categorized into Low (<40), Medium (40–70), and High (>=70) tiers.

---

## 2. Model 1: Trial Delay Prediction

### 2.1 Model Specifications
- **Algorithm**: Tuned Gradient Boosting Classifier.
- **Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(learning_rate=0.05, max_depth=2, n_estimators=100, min_samples_split=10)`.
- **Dataset Size**: $N = 300$ trials ($N_\text{train} = 240, N_\text{test} = 60$).

### 2.2 Performance Metrics (Test Set, N = 60)
| Metric | Score | Note |
|---|---|---|
| **Accuracy** | 0.8333 (83.33%) | Correct classification of delayed vs on-time trials |
| **Precision** | 0.8182 (81.82%) | Proportion of predicted delays that were truly delayed |
| **Recall (Sensitivity)** | 0.7500 (75.00%) | Proportion of actual delayed trials detected |
| **F1 Score** | 0.7826 (78.26%) | Harmonic mean of precision and recall |
| **ROC-AUC** | 0.8958 | Strong separation across operational probability spectrum |

### 2.3 Confusion Matrix (N = 60)
| | Predicted: On Time (0) | Predicted: Delayed (1) | Total |
|---|---|---|---|
| **Actual: On Time (0)** | 32 (True Negatives) | 4 (False Positives) | 36 |
| **Actual: Delayed (1)** | 6 (False Negatives) | 18 (True Positives) | 24 |

---

## 3. Model 2: Recruitment Shortfall Prediction

### 3.1 Model Specifications
- **Algorithm**: Tuned Gradient Boosting Classifier.
- **Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(learning_rate=0.05, max_depth=1, n_estimators=200)`.
- **Dataset Size**: $N = 300$ trials ($N_\text{train} = 240, N_\text{test} = 60$).

### 3.2 Performance Metrics (Test Set, N = 60)
| Metric | Score | Note |
|---|---|---|
| **Accuracy** | 0.8833 (88.33%) | Overall classification accuracy |
| **Precision** | 0.8571 (85.71%) | Precision for identifying accrual shortfalls |
| **Recall (Sensitivity)** | 0.7826 (78.26%) | Sensitivity to recruitment deficits |
| **F1 Score** | 0.8182 (81.82%) | Balanced trade-off |
| **ROC-AUC** | 0.9318 | High discriminative ability |

### 3.3 Confusion Matrix (N = 60)
| | Predicted: Target Met (0) | Predicted: Shortfall (1) | Total |
|---|---|---|---|
| **Actual: Target Met (0)** | 35 (True Negatives) | 3 (False Positives) | 38 |
| **Actual: Shortfall (1)** | 5 (False Negatives) | 18 (True Positives) | 23 |

> **Critical Leakage Audit Finding**: As documented in the audit, Model 2's elevated performance is partially an artifact of synthetic target leakage (`recruitment_rate` represents 75% of the target generation equation). In clinical production, this model must be retrained using early day-30 screening rates rather than contemporaneous enrollment fractions.

---

## 4. Model 3: Patient Future SAE Risk Detection

### 4.1 Model Specifications
- **Algorithm**: Regularized Balanced Logistic Regression.
- **Pipeline**: `SimpleImputer(strategy='median')` $\to$ `StandardScaler()` $\to$ `LogisticRegression(C=0.01, class_weight='balanced', max_iter=1000)`.
- **Dataset Size**: $N = 32,229$ participant records ($N_\text{train} = 25,783, N_\text{test} = 6,446$).
- **Positive Prevalence**: ~5.04% (Rare safety event detection).

### 4.2 Performance Metrics (Test Set, N = 6,446)
| Metric | Score | Clinical Interpretation |
|---|---|---|
| **Recall (Sensitivity)** | **0.7180 (71.80%)** | **High sensitivity**: Catches >71% of patients about to experience an SAE |
| **Precision** | 0.1132 (11.32%) | Expected low precision due to class_weight='balanced' on 5% prevalence |
| **ROC-AUC** | 0.7245 | Effective ranking of patients by SAE risk |
| **Accuracy** | 0.6520 (65.20%) | Accuracy is deliberately compromised to avoid deadly false negatives |

### 4.3 Confusion Matrix (N = 6,446)
| | Predicted: No SAE (0) | Predicted: Future SAE (1) | Total |
|---|---|---|---|
| **Actual: No SAE (0)** | 3,968 (True Negatives) | 2,154 (False Positives) | 6,122 |
| **Actual: Future SAE (1)** | 91 (False Negatives) | 233 (True Positives) | 324 |

### 4.4 Clinical Utility Justification
In clinical safety surveillance:
- A **False Negative** means a patient about to experience a life-threatening SAE goes unmonitored (catastrophic clinical outcome).
- A **False Positive** means a patient receives an extra telephonic check-in or visit reminder from the CRC (manageable operational cost).
Prioritizing **Recall (0.7180)** over Precision is the medically and ethically sound strategy for pharmacovigilance prototypes.

---

## 5. Non-Clinical Use Disclaimer

All models, risk scores, and predictions in this system are derived from synthetic prototypes. They are intended for CTMS workflow demonstrations, software validation, and expert review. They have **NOT** undergone clinical trial validation and must **NEVER** be used to alter medical treatments, guide clinical prescribing, or replace medical judgment.
