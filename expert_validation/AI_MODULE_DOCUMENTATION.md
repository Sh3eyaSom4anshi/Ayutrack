# AyuTrack / AIIA CTMS — AI/ML Module Technical Documentation

## 1. Module 1: Operational Digital Twin

### 1.1 Objectives
The Digital Twin module provides an operational, real-time computational twin of an ongoing clinical trial and its participating hospital sites. It eliminates static guesswork by continuously calculating study health, site performance, and future trajectory from live transaction records.

### 1.2 Mathematical Formulation of Composite Health Score
The **Trial Health Score** $H \in [0.0, 100.0]$ is computed as:
$$H = 0.35 \cdot S_\text{rec} + 0.30 \cdot S_\text{vis} + 0.15 \cdot S_\text{overdue} + 0.10 \cdot S_\text{dev} + 0.10 \cdot S_\text{delay}$$

Where:
- **Recruitment Sub-score**: $S_\text{rec} = \min\left(100.0, \frac{\text{recruitment\_rate}}{0.80} \times 100\right)$
- **Visit Adherence Sub-score**: $S_\text{vis} = \min\left(100.0, \frac{\text{visit\_completion\_rate}}{0.90} \times 100\right)$
- **Overdue Visit Penalty**: $S_\text{overdue} = \max\left(0.0, 100.0 - \text{overdue\_ratio} \times 300\right)$
- **Protocol Deviation Penalty**: $S_\text{dev} = \max\left(0.0, 100.0 - \text{protocol\_deviations} \times 4\right)$
- **Site Activation Penalty**: $S_\text{delay} = \max\left(0.0, 100.0 - \text{mean\_activation\_delay} \times 2\right)$

**Tiers**:
- $H \ge 80.0$: **Optimal**
- $65.0 \le H < 80.0$: **Watchlist**
- $H < 65.0$: **Critical Attention Required**

### 1.3 Longitudinal Milestone S-Curve Trajectory
The engine models study progress across 6 milestones (Day 30, 60, 90, 120, 150, 180) using a logistic accrual function:
$$E(t) = \frac{E_\text{total}}{1 + e^{-6.0(t / 180 - 0.45)}}$$

### 1.4 'What-If' Simulation for Study Rescue
Allows study directors to model the impact of operational interventions:
- Boosting patient recruitment velocity by $X\%$
- Reducing overdue visits by $Y\%$ via patient navigation
- Activating $K$ additional Tier-1 research sites

---

## 2. Module 2: Early Risk Prediction

### 2.1 Model 1: Trial Delay Prediction
- **Target**: `trial_delay` (1 = delayed study completion, 0 = on schedule).
- **Features**: `['recruitment_rate', 'number_of_sites', 'mean_site_activation_delay', 'protocol_deviations', 'visit_completion_rate', 'overdue_visits']`.
- **Model Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(learning_rate=0.05, max_depth=2, n_estimators=100)`.
- **Evaluation**: Accuracy: 0.8333, Precision: 0.8182, Recall: 0.7500, F1: 0.7826, ROC-AUC: 0.8958.

### 2.2 Model 2: Recruitment Shortfall Prediction
- **Target**: `recruitment_shortfall` (1 = participant accrual deficit, 0 = enrollment target met).
- **Features**: `['recruitment_rate', 'number_of_sites', 'mean_site_activation_delay']`.
- **Model Pipeline**: `SimpleImputer(strategy='median')` $\to$ `GradientBoostingClassifier(learning_rate=0.05, max_depth=1, n_estimators=200)`.
- **Evaluation**: Accuracy: 0.8833, Precision: 0.8571, Recall: 0.7826, F1: 0.8182, ROC-AUC: 0.9318.
- *Audit Note*: High performance is driven by synthetic target leakage (`recruitment_rate`).

### 2.3 Model 3: Patient Serious Adverse Event (SAE) Risk Detection
- **Target**: `future_sae` (1 = SAE occurring in prospective 30-day monitoring window, 0 = no SAE).
- **Features**: `['age', 'medical_history_score', 'previous_adverse_events', 'previous_serious_events', 'visit_missed_count', 'days_since_last_visit', 'current_medication_risk']`.
- **Model Pipeline**: `SimpleImputer(strategy='median')` $\to$ `StandardScaler()` $\to$ `LogisticRegression(C=0.01, class_weight='balanced', max_iter=1000)`.
- **Class Imbalance**: ~5% positive incidence. Balanced loss penalizes false negatives heavily.
- **Evaluation**: Recall: 0.7180 (prioritizing safety surveillance), ROC-AUC: 0.7245.

---

## 3. Module 3: Explainable AI (SHAP)

### 3.1 Architecture
The explainer wraps the trained scikit-learn pipeline using a cached `shap.Explainer` parameterized with background samples from the training dataset.

### 3.2 Human-Readable Clinical Risk Attribution
SHAP contributions are ranked by absolute magnitude and converted into intuitive risk statements:
- If $\phi_j > +0.005$: `"[Feature Name] pushed the prediction towards a higher predicted risk."`
- If $\phi_j < -0.005$: `"[Feature Name] pushed the prediction towards a lower predicted risk."`
- Else: `"[Feature Name] had minimal influence on this prediction."`

> **Clinical Disclaimer**: SHAP values indicate statistical model feature attribution within the trained algorithmic pipeline; they do NOT imply medical causality or clinical etiology.

---

## 4. Module 4: Privacy-Preserving Federated Learning

### 4.1 Federated Averaging (FedAvg) Protocol
To simulate multi-centre collaborative clinical research without sharing patient records across hospitals:
1. Each participating hospital (e.g., AIIA, AIIMS, KEM, Tata Memorial, PGIMER) maintains private local patient data $D_k$.
2. In round $t$, the global server broadcasts parameter vector $\theta_t = [W_t, b_t]$ to all active site clients.
3. Each client updates the local model using SGD:
   $$\theta_{t+1}^k = \theta_t - \eta \nabla L_k(\theta_t; D_k)$$
4. Clients transmit only parameter weights $\theta_{t+1}^k$ back to the central server.
5. The server aggregates parameters weighted by local sample size $n_k$:
   $$\theta_{t+1} = \sum_{k=1}^K \frac{n_k}{N} \theta_{t+1}^k$$

### 4.2 Benchmark Comparison
- **Centralized Benchmark AUC** (Hypothetical Pooled Data): **0.5474**
- **Federated Global AUC** (Privacy-Preserved Local Training): **0.5523**
- **AUC Retention**: **100.90%** of centralized performance without raw data exchange.
