"""Adapter connecting FastAPI AI Service to the preserved ai_engine modules."""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import json
import numpy as np

from ai_engine.config.settings import FEATURE_DESCRIPTIONS, RESULTS_DIR
from ai_engine.src.digital_twin.twin_engine import DigitalTwinEngine
from ai_engine.src.explainability.explainer import _extract_raw_shap_1d, explain_record_shap
from ai_engine.src.federated.simulation import FederatedSimulationServer
from ai_engine.src.preprocessing.validator import InputValidationError, validate_and_prepare_features
from ai_engine.src.risk_scoring.scorer import calculate_risk_profile
from ai_service.app.core.model_registry import model_registry


class ModelUnavailableError(RuntimeError):
    """Raised when a requested AI model artifact is not loaded."""


class AiEngineAdapter:
    """Thread-safe adapter over preserved ai_engine models, SHAP, Digital Twin, and FedAvg."""

    def __init__(self) -> None:
        self._twin_engine: Optional[DigitalTwinEngine] = None

    def _get_model(self, model_name: str) -> Any:
        pipeline = model_registry.pipelines.get(model_name)
        if pipeline is None:
            meta = model_registry.metadata.get(model_name)
            err = meta.error if meta and meta.error else f"Model '{model_name}' is not loaded"
            raise ModelUnavailableError(err)
        return pipeline

    def _get_twin_engine(self) -> DigitalTwinEngine:
        if self._twin_engine is None:
            self._twin_engine = DigitalTwinEngine()
        return self._twin_engine

    def run_prediction(
        self,
        model_name: str,
        payload: Dict[str, Any],
        include_explanation: bool = True,
        top_n: int = 5,
    ) -> Dict[str, Any]:
        pipeline = self._get_model(model_name)
        ordered_df, record_ids = validate_and_prepare_features(payload, model_name, strict_bounds=True)

        predicted_classes = pipeline.predict(ordered_df)
        predicted_probabilities = pipeline.predict_proba(ordered_df)
        positive_idx = list(pipeline.classes_).index(1) if hasattr(pipeline, "classes_") else 1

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
            "predicted_probability": risk_profile["predicted_probability"],
            "risk_score": risk_profile["risk_score"],
            "risk_category": risk_profile["risk_category"],
            "shap_available": shap_available,
            "explanation": explanation,
            "feature_contributions": contributions,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    def run_shap_explanation(
        self,
        model_name: str,
        payload: Dict[str, Any],
        top_n: int = 5,
    ) -> Tuple[str, str, List[str], List[Dict[str, Any]]]:
        if not model_registry.shap_installed:
            raise ModelUnavailableError("SHAP library is unavailable in this Python runtime")
        pipeline = self._get_model(model_name)
        ordered_df, record_ids = validate_and_prepare_features(payload, model_name, strict_bounds=True)
        explanation, contributions = self._compute_shap_details(
            pipeline=pipeline,
            model_name=model_name,
            ordered_df=ordered_df,
            top_n=top_n,
        )
        meta = model_registry.metadata[model_name]
        return record_ids[0], meta.model_version, explanation, contributions

    def _compute_shap_details(
        self,
        pipeline: Any,
        model_name: str,
        ordered_df: Any,
        top_n: int,
    ) -> Tuple[List[str], List[Dict[str, Any]]]:
        sample_row = ordered_df.iloc[[0]]
        raw_shap = _extract_raw_shap_1d(pipeline, model_name, sample_row)
        messages = explain_record_shap(
            model=pipeline,
            model_name=model_name,
            feature_df=ordered_df,
            record_index=0,
            top_n=top_n,
        )
        feature_names = list(ordered_df.columns)
        ranked_indices = np.argsort(np.abs(raw_shap))[::-1][:top_n]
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
                "INCREASES_RISK" if shap_val > 0.005 else ("DECREASES_RISK" if shap_val < -0.005 else "MINIMAL")
            )
            contributions.append(
                {
                    "feature": feat,
                    "description": FEATURE_DESCRIPTIONS.get(feat, feat),
                    "value": val,
                    "shap_value": shap_val,
                    "direction": direction,
                }
            )
        return messages, contributions

    def get_synthetic_trial_twin(self, trial_id: str) -> Dict[str, Any]:
        engine = self._get_twin_engine()
        return engine.get_trial_twin(trial_id)

    def compute_live_trial_twin(self, metrics: Dict[str, Any]) -> Dict[str, Any]:
        engine = self._get_twin_engine()
        total_v = int(metrics["total_visits"])
        overdue_v = int(metrics["overdue_visits"])
        overdue_ratio = (overdue_v / total_v) if total_v > 0 else 0.0

        health_score = engine.calculate_trial_health_score(
            recruitment_rate=float(metrics["recruitment_rate"]),
            visit_completion_rate=float(metrics["visit_completion_rate"]),
            overdue_visit_ratio=overdue_ratio,
            protocol_deviations=int(metrics["protocol_deviations"]),
            mean_activation_delay=float(metrics["mean_site_activation_delay"]),
        )
        health_tier = "Optimal" if health_score >= 80 else ("Watchlist" if health_score >= 65 else "Critical")
        return {
            "trial_code": metrics["trial_code"],
            "trial_title": metrics["trial_title"],
            "summary_kpis": {
                "health_score": health_score,
                "health_tier": health_tier,
                "planned_participants": int(metrics["planned_participants"]),
                "enrolled_participants": int(metrics["enrolled_participants"]),
                "recruitment_rate": float(metrics["recruitment_rate"]),
                "active_sites": int(metrics["active_sites"]),
                "visit_completion_rate": float(metrics["visit_completion_rate"]),
                "total_visits": total_v,
                "overdue_visits": overdue_v,
                "protocol_deviations": int(metrics["protocol_deviations"]),
                "adverse_events_count": int(metrics.get("adverse_events_count", 0)),
                "serious_adverse_events": int(metrics.get("serious_adverse_events", 0)),
            },
            "generated_at": datetime.now(timezone.utc).isoformat(),
        }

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

    def run_federated_simulation(self, client_site_ids: List[str], num_rounds: int) -> Dict[str, Any]:
        server = FederatedSimulationServer(client_site_ids=client_site_ids, num_rounds=num_rounds)
        return server.run_simulation()

    def get_latest_federated_results(self) -> Dict[str, Any]:
        res_path = Path(RESULTS_DIR) / "federated_experiment_results.json"
        if not res_path.exists():
            return FederatedSimulationServer().run_simulation()
        with open(res_path, "r", encoding="utf-8") as f:
            return json.load(f)


ai_adapter = AiEngineAdapter()
