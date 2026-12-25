"""Adapter connecting FastAPI AI Service to the preserved ai_engine modules."""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import json

import numpy as np

from ai_engine.config.settings import (
    FEATURE_DESCRIPTIONS,
    RESULTS_DIR,
    SYNTHETIC_DATA_DIR,
    SYNTHETIC_V3_DATA_DIR,
)
from ai_engine.src.digital_twin.twin_engine import DigitalTwinEngine
from ai_engine.src.explainability.explainer import (
    _extract_raw_shap_1d,
    explain_record_shap,
)
from ai_engine.src.federated.simulation import FederatedSimulationServer
from ai_engine.src.preprocessing.validator import (
    InputValidationError,
    validate_and_prepare_features,
)
from ai_engine.src.risk_scoring.scorer import calculate_risk_profile
from ai_service.app.core.model_registry import model_registry


class ModelUnavailableError(RuntimeError):
    """Raised when a requested AI model artifact is not loaded."""


class AiEngineAdapter:
    """Adapter over preserved AI models, SHAP, Digital Twin, and FedAvg."""

    def __init__(self) -> None:
        self._twin_engine: Optional[DigitalTwinEngine] = None

    # ---------------------------------------------------------
    # MODEL ACCESS
    # ---------------------------------------------------------

    def _get_model(self, model_name: str) -> Any:
        pipeline = model_registry.pipelines.get(model_name)

        if pipeline is None:
            meta = model_registry.metadata.get(model_name)

            err = (
                meta.error
                if meta and meta.error
                else f"Model '{model_name}' is not loaded"
            )

            raise ModelUnavailableError(err)

        return pipeline

    # ---------------------------------------------------------
    # DIGITAL TWIN ENGINE
    # ---------------------------------------------------------

    def _get_twin_engine(self) -> DigitalTwinEngine:
        if self._twin_engine is None:
            self._twin_engine = DigitalTwinEngine()

        return self._twin_engine

    # ---------------------------------------------------------
    # AI PREDICTION
    # ---------------------------------------------------------

    def run_prediction(
        self,
        model_name: str,
        payload: Dict[str, Any],
        include_explanation: bool = True,
        top_n: int = 5,
    ) -> Dict[str, Any]:

        pipeline = self._get_model(model_name)

        ordered_df, record_ids = validate_and_prepare_features(
            payload,
            model_name,
            strict_bounds=True,
        )

        predicted_classes = pipeline.predict(ordered_df)
        predicted_probabilities = pipeline.predict_proba(ordered_df)

        positive_idx = (
            list(pipeline.classes_).index(1)
            if hasattr(pipeline, "classes_")
            else 1
        )

        prob = float(predicted_probabilities[0, positive_idx])
        pred_cls = int(predicted_classes[0])

        risk_profile = calculate_risk_profile(prob)

        explanation: List[str] = []
        contributions: List[Dict[str, Any]] = []

        shap_available = model_registry.shap_installed

        if include_explanation and shap_available:
            explanation, contributions = self._compute_shap_details(
                pipeline=pipeline,
                model_name=model_name,
                ordered_df=ordered_df,
                top_n=top_n,
            )

        meta = model_registry.metadata[model_name]

        return {
            "record_id": record_ids[0],
            "model_name": model_name,
            "model_version": meta.model_version,
            "predicted_class": pred_cls,
            "predicted_probability": risk_profile[
                "predicted_probability"
            ],
            "risk_score": risk_profile["risk_score"],
            "risk_category": risk_profile["risk_category"],
            "shap_available": shap_available,
            "explanation": explanation,
            "feature_contributions": contributions,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    # ---------------------------------------------------------
    # SHAP EXPLANATION
    # ---------------------------------------------------------

    def run_shap_explanation(
        self,
        model_name: str,
        payload: Dict[str, Any],
        top_n: int = 5,
    ) -> Tuple[str, str, List[str], List[Dict[str, Any]]]:

        if not model_registry.shap_installed:
            raise ModelUnavailableError(
                "SHAP library is unavailable in this Python runtime"
            )

        pipeline = self._get_model(model_name)

        ordered_df, record_ids = validate_and_prepare_features(
            payload,
            model_name,
            strict_bounds=True,
        )

        explanation, contributions = self._compute_shap_details(
            pipeline=pipeline,
            model_name=model_name,
            ordered_df=ordered_df,
            top_n=top_n,
        )

        meta = model_registry.metadata[model_name]

        return (
            record_ids[0],
            meta.model_version,
            explanation,
            contributions,
        )

    def _compute_shap_details(
        self,
        pipeline: Any,
        model_name: str,
        ordered_df: Any,
        top_n: int,
    ) -> Tuple[List[str], List[Dict[str, Any]]]:

        sample_row = ordered_df.iloc[[0]]

        raw_shap = _extract_raw_shap_1d(
            pipeline,
            model_name,
            sample_row,
        )

        messages = explain_record_shap(
            model=pipeline,
            model_name=model_name,
            feature_df=ordered_df,
            record_index=0,
            top_n=top_n,
        )

        feature_names = list(ordered_df.columns)

        ranked_indices = np.argsort(
            np.abs(raw_shap)
        )[::-1][:top_n]

        contributions: List[Dict[str, Any]] = []

        for idx in ranked_indices:
            feat = feature_names[idx]

            val = ordered_df.iloc[0][feat]

            if hasattr(val, "item"):
                val = val.item()

            if isinstance(val, float) and np.isnan(val):
                val = None

            shap_val = round(float(raw_shap[idx]), 6)

            direction = (
                "INCREASES_RISK"
                if shap_val > 0.005
                else (
                    "DECREASES_RISK"
                    if shap_val < -0.005
                    else "MINIMAL"
                )
            )

            contributions.append(
                {
                    "feature": feat,
                    "description": FEATURE_DESCRIPTIONS.get(
                        feat,
                        feat,
                    ),
                    "value": val,
                    "shap_value": shap_val,
                    "direction": direction,
                }
            )

        return messages, contributions

    # ---------------------------------------------------------
    # SYNTHETIC DATASET: LIST TRIALS
    # ---------------------------------------------------------

    def list_synthetic_trials(self) -> Dict[str, Any]:
        """
        Return trial records available in the existing
        synthetic CSV dataset.
        """

        import pandas as pd

        csv_path = SYNTHETIC_DATA_DIR / "trials.csv"

        if not csv_path.exists():
            raise FileNotFoundError(
                f"Synthetic trial dataset not found: {csv_path}"
            )

        df = pd.read_csv(csv_path)

        required_columns = [
            "trial_id",
            "trial_title",
            "phase",
            "therapeutic_area",
            "recruitment_rate",
            "number_of_sites",
            "mean_site_activation_delay",
            "protocol_deviations",
            "visit_completion_rate",
            "overdue_visits",
        ]

        missing = [
            column
            for column in required_columns
            if column not in df.columns
        ]

        if missing:
            raise ValueError(
                f"Missing required dataset columns: {missing}"
            )

        records = []

        for _, row in df.iterrows():
            records.append(
                {
                    "trial_id": str(row["trial_id"]),
                    "trial_title": str(row["trial_title"]),
                    "phase": str(row["phase"]),
                    "therapeutic_area": str(
                        row["therapeutic_area"]
                    ),
                    "trial_start_date": str(row["trial_start_date"]) if "trial_start_date" in df.columns else None,
                    "snapshot_date": str(row["snapshot_date"]) if "snapshot_date" in df.columns else None,
                    "planned_participants": int(row["planned_participants"]) if "planned_participants" in df.columns else None,
                    "enrolled_participants": int(row["enrolled_participants"]) if "enrolled_participants" in df.columns else None,
                    "recruitment_rate": float(
                        row["recruitment_rate"]
                    ),
                    "number_of_sites": int(
                        row["number_of_sites"]
                    ),
                    "mean_site_activation_delay": float(
                        row["mean_site_activation_delay"]
                    ),
                    "protocol_deviations": int(
                        row["protocol_deviations"]
                    ),
                    "total_visits": int(row["total_visits"]) if "total_visits" in df.columns else None,
                    "completed_visits": int(row["completed_visits"]) if "completed_visits" in df.columns else None,
                    "visit_completion_rate": float(
                        row["visit_completion_rate"]
                    ),
                    "overdue_visits": int(
                        row["overdue_visits"]
                    ),
                    "adverse_events": int(row["adverse_events"]) if "adverse_events" in df.columns else None,
                }
            )

        return {
            "total": len(records),
            "items": records,
            "source": "ai_engine/data/synthetic/trials.csv",
        }

    # ---------------------------------------------------------
    # SYNTHETIC DATASET: TRIAL DELAY PREDICTION
    # ---------------------------------------------------------

    def predict_synthetic_trial_delay(
        self,
        trial_id: str,
        include_explanation: bool = True,
        top_n_explanations: int = 3,
    ) -> Dict[str, Any]:
        """
        Run the existing trial-delay model using a record
        from the synthetic trials CSV dataset.
        """

        import pandas as pd

        csv_path = SYNTHETIC_DATA_DIR / "trials.csv"

        if not csv_path.exists():
            raise FileNotFoundError(
                f"Synthetic trial dataset not found: {csv_path}"
            )

        df = pd.read_csv(csv_path)

        if "trial_id" not in df.columns:
            raise ValueError(
                "The synthetic trials dataset does not contain "
                "the trial_id column."
            )

        matches = df[
            df["trial_id"].astype(str) == str(trial_id)
        ]

        if matches.empty:
            raise ValueError(
                f"Trial '{trial_id}' was not found."
            )

        row = matches.iloc[0]

        payload = {
            "record_id": str(trial_id),
            "recruitment_rate": float(
                row["recruitment_rate"]
            ),
            "number_of_sites": int(
                row["number_of_sites"]
            ),
            "mean_site_activation_delay": float(
                row["mean_site_activation_delay"]
            ),
            "protocol_deviations": int(
                row["protocol_deviations"]
            ),
            "visit_completion_rate": float(
                row["visit_completion_rate"]
            ),
            "overdue_visits": int(
                row["overdue_visits"]
            ),
        }

        return self.run_prediction(
            model_name="trial_delay",
            payload=payload,
            include_explanation=include_explanation,
            top_n=top_n_explanations,
        )

    def predict_synthetic_trial_recruitment(
        self,
        trial_id: str,
        include_explanation: bool = True,
        top_n_explanations: int = 3,
    ) -> Dict[str, Any]:
        """Run the existing recruitment_shortfall model on a synthetic CSV trial."""
        import pandas as pd

        csv_path = SYNTHETIC_DATA_DIR / "trials.csv"
        if not csv_path.exists():
            raise FileNotFoundError(f"Synthetic trial dataset not found: {csv_path}")

        df = pd.read_csv(csv_path)
        matches = df[df["trial_id"].astype(str) == str(trial_id)]
        if matches.empty:
            raise ValueError(f"Trial '{trial_id}' was not found.")

        row = matches.iloc[0]
        payload = {
            "record_id": str(trial_id),
            "recruitment_rate": float(row["recruitment_rate"]),
            "number_of_sites": int(row["number_of_sites"]),
            "mean_site_activation_delay": float(row["mean_site_activation_delay"]),
        }

        return self.run_prediction(
            model_name="recruitment_shortfall",
            payload=payload,
            include_explanation=include_explanation,
            top_n=min(top_n_explanations, 3),
        )

    # ---------------------------------------------------------
    # SYNTHETIC DATASET: PATIENTS & SAE RISK
    # ---------------------------------------------------------

    @staticmethod
    def _clean_optional(val: Any, cast=None):
        import pandas as pd

        if val is None or (isinstance(val, float) and np.isnan(val)) or pd.isna(val):
            return None
        return cast(val) if cast else val

    def list_synthetic_patients(
        self,
        trial_id: Optional[str] = None,
        limit: int = 50,
    ) -> Dict[str, Any]:
        """Return synthetic participant feature rows from patient_risk_v3.csv (excluding target column)."""
        import pandas as pd

        csv_path = SYNTHETIC_V3_DATA_DIR / "patient_risk_v3.csv"
        if not csv_path.exists():
            raise FileNotFoundError(f"Synthetic patient dataset not found: {csv_path}")

        df = pd.read_csv(csv_path, low_memory=False)
        if trial_id:
            df = df[df["trial_id"].astype(str) == str(trial_id)]

        total_matching = int(len(df))
        subset = df.head(max(1, min(limit, 200)))
        items = []
        for _, row in subset.iterrows():
            items.append(
                {
                    "participant_id": str(row["participant_id"]),
                    "trial_id": str(row["trial_id"]),
                    "site_id": str(row["site_id"]),
                    "prediction_date": str(row["prediction_date"]),
                    "age": int(row["age"]),
                    "medical_history_score": int(row["medical_history_score"]),
                    "previous_adverse_events": int(row["previous_adverse_events"]),
                    "previous_serious_events": int(row["previous_serious_events"]),
                    "visit_missed_count": int(row["visit_missed_count"]),
                    "days_since_last_visit": int(row["days_since_last_visit"]),
                    "current_medication_risk": int(row["current_medication_risk"]),
                    "is_exposed_at_pred_date": int(row["is_exposed_at_pred_date"]),
                    "product_category": str(row["product_category"]),
                    "formulation_type": self._clean_optional(row["formulation_type"], str),
                    "actual_dose": self._clean_optional(row["actual_dose"], float),
                    "administration_route": self._clean_optional(row["administration_route"], str),
                    "frequency": self._clean_optional(row["frequency"], str),
                    "exposure_duration_days": int(row["exposure_duration_days"]),
                    "prior_dose_modification": int(row["prior_dose_modification"]),
                    "prior_treatment_interruption": int(row["prior_treatment_interruption"]),
                    "concomitant_medication_count": int(row["concomitant_medication_count"]),
                    "is_control_or_placebo": int(row["is_control_or_placebo"]),
                }
            )

        return {
            "total": total_matching,
            "returned": len(items),
            "items": items,
            "source": "ai_engine/data/synthetic_v3/patient_risk_v3.csv",
        }

    def predict_synthetic_patient_sae_risk(
        self,
        participant_id: str,
        model_name: str = "safety_signal_v3",
        include_explanation: bool = True,
        top_n_explanations: int = 5,
    ) -> Dict[str, Any]:
        """Run safety_signal_v3 or safety_signal using a synthetic participant row."""
        import pandas as pd

        if model_name not in ("safety_signal_v3", "safety_signal"):
            raise ValueError(f"Unsupported SAE model '{model_name}'.")

        csv_path = SYNTHETIC_V3_DATA_DIR / "patient_risk_v3.csv"
        if not csv_path.exists():
            raise FileNotFoundError(f"Synthetic patient dataset not found: {csv_path}")

        df = pd.read_csv(csv_path, low_memory=False)
        matches = df[df["participant_id"].astype(str) == str(participant_id)]
        if matches.empty:
            raise ValueError(f"Participant '{participant_id}' was not found.")

        row = matches.iloc[0]
        payload: Dict[str, Any] = {
            "record_id": str(participant_id),
            "age": int(row["age"]),
            "medical_history_score": int(row["medical_history_score"]),
            "previous_adverse_events": int(row["previous_adverse_events"]),
            "previous_serious_events": int(row["previous_serious_events"]),
            "visit_missed_count": int(row["visit_missed_count"]),
            "days_since_last_visit": int(row["days_since_last_visit"]),
            "current_medication_risk": int(row["current_medication_risk"]),
        }

        if model_name == "safety_signal_v3":
            payload.update(
                {
                    "is_exposed_at_pred_date": int(row["is_exposed_at_pred_date"]),
                    "actual_dose": self._clean_optional(row["actual_dose"], float),
                    "exposure_duration_days": int(row["exposure_duration_days"]),
                    "prior_dose_modification": int(row["prior_dose_modification"]),
                    "prior_treatment_interruption": int(row["prior_treatment_interruption"]),
                    "concomitant_medication_count": int(row["concomitant_medication_count"]),
                    "is_control_or_placebo": int(row["is_control_or_placebo"]),
                    "product_category": str(row["product_category"]),
                    "formulation_type": self._clean_optional(row["formulation_type"], str),
                    "administration_route": self._clean_optional(row["administration_route"], str),
                    "frequency": self._clean_optional(row["frequency"], str),
                }
            )

        return self.run_prediction(
            model_name=model_name,
            payload=payload,
            include_explanation=include_explanation,
            top_n=top_n_explanations,
        )

    # ---------------------------------------------------------
    # DIGITAL TWIN: SYNTHETIC TRIAL
    # ---------------------------------------------------------

    def get_synthetic_trial_twin(
        self,
        trial_id: str,
    ) -> Dict[str, Any]:

        engine = self._get_twin_engine()

        return engine.get_trial_twin(trial_id)

    # ---------------------------------------------------------
    # DIGITAL TWIN: LIVE TRIAL
    # ---------------------------------------------------------

    def compute_live_trial_twin(
        self,
        metrics: Dict[str, Any],
    ) -> Dict[str, Any]:

        engine = self._get_twin_engine()

        total_v = int(metrics["total_visits"])
        overdue_v = int(metrics["overdue_visits"])

        overdue_ratio = (
            overdue_v / total_v
            if total_v > 0
            else 0.0
        )

        health_score = engine.calculate_trial_health_score(
            recruitment_rate=float(
                metrics["recruitment_rate"]
            ),
            visit_completion_rate=float(
                metrics["visit_completion_rate"]
            ),
            overdue_visit_ratio=overdue_ratio,
            protocol_deviations=int(
                metrics["protocol_deviations"]
            ),
            mean_activation_delay=float(
                metrics["mean_site_activation_delay"]
            ),
        )

        health_tier = (
            "Optimal"
            if health_score >= 80
            else (
                "Watchlist"
                if health_score >= 65
                else "Critical"
            )
        )

        return {
            "trial_code": metrics["trial_code"],
            "trial_title": metrics["trial_title"],
            "summary_kpis": {
                "health_score": health_score,
                "health_tier": health_tier,
                "planned_participants": int(
                    metrics["planned_participants"]
                ),
                "enrolled_participants": int(
                    metrics["enrolled_participants"]
                ),
                "recruitment_rate": float(
                    metrics["recruitment_rate"]
                ),
                "active_sites": int(
                    metrics["active_sites"]
                ),
                "visit_completion_rate": float(
                    metrics["visit_completion_rate"]
                ),
                "total_visits": total_v,
                "overdue_visits": overdue_v,
                "protocol_deviations": int(
                    metrics["protocol_deviations"]
                ),
                "adverse_events_count": int(
                    metrics.get("adverse_events_count", 0)
                ),
                "serious_adverse_events": int(
                    metrics.get("serious_adverse_events", 0)
                ),
            },
            "generated_at": datetime.now(
                timezone.utc
            ).isoformat(),
        }

    # ---------------------------------------------------------
    # DIGITAL TWIN: WHAT-IF SIMULATION
    # ---------------------------------------------------------

    def simulate_what_if(
        self,
        trial_id: str,
        recruitment_boost_pct: float,
        overdue_reduction_pct: float,
        add_tier1_sites: int,
    ) -> Dict[str, Any]:

        engine = self._get_twin_engine()

        return engine.simulate_what_if_scenario(
            trial_id=trial_id,
            recruitment_boost_pct=recruitment_boost_pct,
            overdue_reduction_pct=overdue_reduction_pct,
            add_tier1_sites=add_tier1_sites,
        )

    def simulate_what_if_live(
        self,
        metrics: Dict[str, Any],
        recruitment_boost_pct: float,
        overdue_reduction_pct: float,
        add_tier1_sites: int,
    ) -> Dict[str, Any]:

        engine = self._get_twin_engine()

        total_v = int(metrics["total_visits"])
        base_overdue = int(metrics["overdue_visits"])
        base_overdue_ratio = (base_overdue / total_v) if total_v > 0 else 0.0
        base_rec_rate = float(metrics["recruitment_rate"])
        base_vis_rate = float(metrics["visit_completion_rate"])
        base_planned = int(metrics["planned_participants"])
        base_enrolled = int(metrics["enrolled_participants"])
        base_sites = int(metrics["active_sites"])
        base_delay = float(metrics["mean_site_activation_delay"])
        deviations = int(metrics["protocol_deviations"])

        base_health = engine.calculate_trial_health_score(
            recruitment_rate=base_rec_rate,
            visit_completion_rate=base_vis_rate,
            overdue_visit_ratio=base_overdue_ratio,
            protocol_deviations=deviations,
            mean_activation_delay=base_delay,
        )

        sim_enrolled = int(round(base_enrolled * (1.0 + recruitment_boost_pct / 100.0)))
        if add_tier1_sites > 0:
            sim_enrolled += add_tier1_sites * 35

        sim_planned = base_planned + (add_tier1_sites * 40)
        sim_rec_rate = min(1.0, sim_enrolled / max(1, sim_planned))

        sim_overdue = max(0, int(round(base_overdue * (1.0 - overdue_reduction_pct / 100.0))))
        sim_comp_rate = (
            (total_v - sim_overdue) / total_v
            if total_v > 0
            else base_vis_rate
        )
        sim_overdue_ratio = (sim_overdue / total_v) if total_v > 0 else 0.0

        effective_base_sites = max(1, base_sites)
        if add_tier1_sites > 0:
            sim_activation_delay = (
                (base_delay * effective_base_sites) + (12.0 * add_tier1_sites)
            ) / (effective_base_sites + add_tier1_sites)
        else:
            sim_activation_delay = base_delay

        sim_health = engine.calculate_trial_health_score(
            recruitment_rate=sim_rec_rate,
            visit_completion_rate=sim_comp_rate,
            overdue_visit_ratio=sim_overdue_ratio,
            protocol_deviations=deviations,
            mean_activation_delay=sim_activation_delay,
        )

        def _tier(score: float) -> str:
            return "Optimal" if score >= 80 else ("Watchlist" if score >= 65 else "Critical")

        return {
            "trial_id": metrics["trial_code"],
            "scenario": {
                "recruitment_boost_pct": recruitment_boost_pct,
                "overdue_reduction_pct": overdue_reduction_pct,
                "added_tier1_sites": add_tier1_sites,
            },
            "baseline": {
                "health_score": base_health,
                "health_tier": _tier(base_health),
                "enrolled_participants": base_enrolled,
                "recruitment_rate": round(base_rec_rate, 4),
                "overdue_visits": base_overdue,
                "active_sites": base_sites,
                "visit_completion_rate": round(base_vis_rate, 4),
            },
            "simulated": {
                "health_score": sim_health,
                "health_tier": _tier(sim_health),
                "enrolled_participants": sim_enrolled,
                "recruitment_rate": round(sim_rec_rate, 4),
                "overdue_visits": sim_overdue,
                "active_sites": base_sites + add_tier1_sites,
                "visit_completion_rate": round(sim_comp_rate, 4),
                "health_score_delta": round(sim_health - base_health, 2),
            },
        }

    # ---------------------------------------------------------
    # FEDERATED LEARNING SIMULATION
    # ---------------------------------------------------------

    def run_federated_simulation(
        self,
        client_site_ids: List[str],
        num_rounds: int,
    ) -> Dict[str, Any]:

        server = FederatedSimulationServer(
            client_site_ids=client_site_ids,
            num_rounds=num_rounds,
        )

        return server.run_simulation()

    def get_latest_federated_results(self) -> Dict[str, Any]:

        res_path = (
            Path(RESULTS_DIR)
            / "federated_experiment_results.json"
        )

        if not res_path.exists():
            return FederatedSimulationServer().run_simulation()

        with open(res_path, "r", encoding="utf-8") as f:
            return json.load(f)


# -------------------------------------------------------------
# SHARED ADAPTER INSTANCE
# -------------------------------------------------------------

ai_adapter = AiEngineAdapter()