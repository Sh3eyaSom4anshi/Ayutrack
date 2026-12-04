"""AyuTrack / AIIA CTMS - Federated Learning Local Multi-Site Simulation.

Simulates privacy-preserving multi-site collaborative learning across persistent research sites:
1. Partitions patient-level clinical risk data by persistent hospital research site
2. Local training at each site client via balanced `partial_fit` updates (no raw patient data exchanged)
3. Federated Averaging (FedAvg) parameter aggregation across communication rounds
4. Global evaluation against held-out multi-site test set (ROC-AUC, PR-AUC, Precision, Recall, F1, Confusion Matrix)
5. Benchmark comparison with a Centralized Baseline model (pooled data)
6. Export of client metrics, convergence history, and summary report

DISCLAIMER: This is a reproducible local simulation proof-of-concept using synthetic data.
No formal differential privacy or cryptographic secure aggregation is claimed.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd
from sklearn.linear_model import SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    f1_score,
    log_loss,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.preprocessing import StandardScaler
from sklearn.utils.class_weight import compute_sample_weight

from ai_engine.config.settings import (
    SYNTHETIC_DATA_DIR,
    SAFETY_SIGNAL_FEATURES,
    RESULTS_DIR,
)


class SiteClient:
    """Simulated hospital research-site client training locally on private patient records."""

    def __init__(self, site_id: str, site_name: str, X_local: np.ndarray, y_local: np.ndarray):
        self.site_id = site_id
        self.site_name = site_name
        self.X_local = X_local
        self.y_local = y_local
        self.sample_count = len(X_local)

    def train_round(self, global_weights: np.ndarray, global_bias: np.ndarray, epochs: int = 5) -> Tuple[np.ndarray, np.ndarray, float, float]:
        """Perform balanced local `partial_fit` updates initialized from global model weights."""
        model = SGDClassifier(
            loss="log_loss",
            penalty="l2",
            alpha=0.01,
            learning_rate="constant",
            eta0=0.005,
            random_state=42,
        )

        # Initialize with current global parameters
        model.coef_ = global_weights.copy()
        model.intercept_ = global_bias.copy()
        model.classes_ = np.array([0, 1])

        sample_weights = compute_sample_weight("balanced", self.y_local)
        rng = np.random.default_rng(42)
        for _ in range(epochs):
            perm = rng.permutation(self.sample_count)
            model.partial_fit(
                self.X_local[perm],
                self.y_local[perm],
                classes=np.array([0, 1]),
                sample_weight=sample_weights[perm],
            )

        probs = model.predict_proba(self.X_local)
        preds = model.predict(self.X_local)

        loc_loss = float(log_loss(self.y_local, probs, labels=[0, 1]))
        loc_acc = float(accuracy_score(self.y_local, preds))

        return model.coef_.copy(), model.intercept_.copy(), round(loc_loss, 4), round(loc_acc, 4)


class FederatedSimulationServer:
    """Centralized orchestrator running FedAvg aggregation across participating hospital sites."""

    def __init__(
        self,
        data_dir: Path = SYNTHETIC_DATA_DIR,
        client_site_ids: Optional[List[str]] = None,
        num_rounds: int = 5
    ):
        self.data_dir = data_dir
        self.client_site_ids = client_site_ids or ["SITE_001", "SITE_002", "SITE_003", "SITE_004", "SITE_005"]
        self.num_rounds = num_rounds
        self.scaler = StandardScaler()

    def run_simulation(self) -> Dict[str, Any]:
        """Execute full multi-round Federated Learning experiment and centralized comparison."""
        print(f"Loading patient risk data for Federated Learning simulation across sites: {self.client_site_ids}...")
        df = pd.read_csv(self.data_dir / "patient_risk.csv", low_memory=False)
        sites_df = pd.read_csv(self.data_dir / "research_sites.csv", low_memory=False)
        site_name_map = sites_df.set_index("site_id")["site_name"].to_dict()

        client_data = df[df["site_id"].isin(self.client_site_ids)].copy()

        # Global test set (20% held-out across participating sites)
        test_samples = client_data.groupby("site_id", group_keys=False).apply(
            lambda x: x.sample(frac=0.20, random_state=42)
        )
        train_samples = client_data.drop(test_samples.index)

        X_train_raw = train_samples[SAFETY_SIGNAL_FEATURES].values
        self.scaler.fit(X_train_raw)

        X_test = self.scaler.transform(test_samples[SAFETY_SIGNAL_FEATURES].values)
        y_test = test_samples["future_sae"].values

        # 1. Train Balanced Centralized Baseline (All training data pooled centrally)
        print("Training Balanced Centralized Baseline model (pooled data)...")
        central_model = SGDClassifier(
            loss="log_loss",
            penalty="l2",
            alpha=0.01,
            class_weight="balanced",
            max_iter=1000,
            random_state=42
        )
        X_train_all = self.scaler.transform(train_samples[SAFETY_SIGNAL_FEATURES].values)
        y_train_all = train_samples["future_sae"].values
        central_model.fit(X_train_all, y_train_all)

        central_prob = central_model.predict_proba(X_test)[:, 1]
        central_pred = central_model.predict(X_test)
        central_auc = round(float(roc_auc_score(y_test, central_prob)), 4)
        central_pr_auc = round(float(average_precision_score(y_test, central_prob)), 4)
        central_acc = round(float(accuracy_score(y_test, central_pred)), 4)
        central_prec = round(float(precision_score(y_test, central_pred, zero_division=0)), 4)
        central_rec = round(float(recall_score(y_test, central_pred, zero_division=0)), 4)
        central_f1 = round(float(f1_score(y_test, central_pred, zero_division=0)), 4)
        central_cm = confusion_matrix(y_test, central_pred, labels=[0, 1]).tolist()

        # 2. Setup Local Clients (Data remains strictly local to each site)
        clients: List[SiteClient] = []
        for s_id in self.client_site_ids:
            site_subset = train_samples[train_samples["site_id"] == s_id]
            X_site = self.scaler.transform(site_subset[SAFETY_SIGNAL_FEATURES].values)
            y_site = site_subset["future_sae"].values
            s_name = site_name_map.get(s_id, f"Research Site {s_id}")
            clients.append(SiteClient(s_id, s_name, X_site, y_site))

        total_train_samples = sum(c.sample_count for c in clients)
        client_weights = [c.sample_count / total_train_samples for c in clients]

        num_features = len(SAFETY_SIGNAL_FEATURES)
        global_weights = np.zeros((1, num_features))
        global_bias = np.zeros(1)

        rounds_history = []

        print(f"Starting {self.num_rounds} Federated Communication Rounds (Balanced FedAvg)...")
        for r in range(1, self.num_rounds + 1):
            round_client_weights = []
            round_client_biases = []
            round_client_metrics = []

            for client in clients:
                up_w, up_b, loc_loss, loc_acc = client.train_round(global_weights, global_bias)
                round_client_weights.append(up_w)
                round_client_biases.append(up_b)
                round_client_metrics.append({
                    "site_id": client.site_id,
                    "site_name": client.site_name,
                    "sample_count": client.sample_count,
                    "local_loss": loc_loss,
                    "local_accuracy": loc_acc
                })

            new_global_w = np.zeros_like(global_weights)
            new_global_b = np.zeros_like(global_bias)
            for w, b, frac in zip(round_client_weights, round_client_biases, client_weights):
                new_global_w += (w * frac)
                new_global_b += (b * frac)

            global_weights = new_global_w
            global_bias = new_global_b

            global_eval_model = SGDClassifier(loss="log_loss", penalty="l2", random_state=42)
            global_eval_model.coef_ = global_weights.copy()
            global_eval_model.intercept_ = global_bias.copy()
            global_eval_model.classes_ = np.array([0, 1])

            glob_probs = global_eval_model.predict_proba(X_test)[:, 1]
            glob_preds = global_eval_model.predict(X_test)

            glob_auc = round(float(roc_auc_score(y_test, glob_probs)), 4)
            glob_pr_auc = round(float(average_precision_score(y_test, glob_probs)), 4)
            glob_acc = round(float(accuracy_score(y_test, glob_preds)), 4)
            glob_prec = round(float(precision_score(y_test, glob_preds, zero_division=0)), 4)
            glob_rec = round(float(recall_score(y_test, glob_preds, zero_division=0)), 4)
            glob_f1 = round(float(f1_score(y_test, glob_preds, zero_division=0)), 4)
            glob_loss = round(float(log_loss(y_test, glob_probs, labels=[0, 1])), 4)
            glob_cm = confusion_matrix(y_test, glob_preds, labels=[0, 1]).tolist()

            rounds_history.append({
                "round": r,
                "global_auc": glob_auc,
                "global_pr_auc": glob_pr_auc,
                "global_accuracy": glob_acc,
                "global_precision": glob_prec,
                "global_recall": glob_rec,
                "global_f1": glob_f1,
                "global_log_loss": glob_loss,
                "confusion_matrix": glob_cm,
                "client_metrics": round_client_metrics
            })
            print(
                f"Round {r}/{self.num_rounds}: Global AUC={glob_auc}, PR-AUC={glob_pr_auc}, "
                f"Recall={glob_rec}, F1={glob_f1}, Acc={glob_acc}, Loss={glob_loss}"
            )

        final_round = rounds_history[-1]
        results = {
            "experiment_id": f"EXP_FED_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
            "task": "Patient SAE Safety Signal Detection",
            "algorithm": "Balanced Federated Averaging (FedAvg)",
            "communication_rounds": self.num_rounds,
            "participating_sites_count": len(clients),
            "total_local_samples": total_train_samples,
            "held_out_test_samples": len(y_test),
            "client_breakdown": [
                {"site_id": c.site_id, "site_name": c.site_name, "sample_count": c.sample_count, "dataset_fraction": round(c.sample_count / total_train_samples, 4)}
                for c in clients
            ],
            "baseline_comparison": {
                "centralized_pooled_auc": central_auc,
                "centralized_pooled_pr_auc": central_pr_auc,
                "centralized_pooled_accuracy": central_acc,
                "centralized_pooled_precision": central_prec,
                "centralized_pooled_recall": central_rec,
                "centralized_pooled_f1": central_f1,
                "centralized_confusion_matrix": central_cm,
                "federated_global_auc": final_round["global_auc"],
                "federated_global_pr_auc": final_round["global_pr_auc"],
                "federated_global_accuracy": final_round["global_accuracy"],
                "federated_global_precision": final_round["global_precision"],
                "federated_global_recall": final_round["global_recall"],
                "federated_global_f1": final_round["global_f1"],
                "federated_confusion_matrix": final_round["confusion_matrix"],
                "auc_retention_pct": round((final_round["global_auc"] / central_auc) * 100.0, 2)
            },
            "rounds_history": rounds_history,
            "simulated_at": datetime.now(timezone.utc).isoformat(),
            "disclaimer": "Simulated local federated learning proof-of-concept using synthetic data. No actual hospital data transfer was performed."
        }

        out_file = RESULTS_DIR / "federated_experiment_results.json"
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2)

        print(f"Federated experiment results saved to: {out_file}")
        return results


def run_federated_simulation() -> Dict[str, Any]:
    """Execute federated simulation helper."""
    server = FederatedSimulationServer()
    return server.run_simulation()


if __name__ == "__main__":
    run_federated_simulation()
