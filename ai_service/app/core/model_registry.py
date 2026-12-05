"""Lifecycle-managed model registry wrapping preserved ai_engine artifacts."""

from dataclasses import dataclass, field
import importlib.util
from pathlib import Path
from typing import Any, Dict, List, Optional

from ai_engine.config.settings import (
    MODELS_DIR,
    RECRUITMENT_FEATURES,
    SAFETY_SIGNAL_FEATURES,
    SAFETY_SIGNAL_V3_FEATURES,
    SYNTHETIC_DATA_DIR,
    TRIAL_DELAY_FEATURES,
)
from ai_engine.src.prediction.loader import MODEL_FILE_MAP, load_model_pipeline


@dataclass
class ModelMetadata:
    model_name: str
    model_version: str
    artifact_filename: str
    artifact_path: str
    loaded: bool
    pipeline_type: Optional[str] = None
    expected_features: List[str] = field(default_factory=list)
    shap_supported: bool = False
    error: Optional[str] = None
    notes: Optional[str] = None


class ModelRegistry:
    """Loads saved .pkl models once at startup and tracks service readiness."""

    MODEL_SPECS = {
        "safety_signal_v3": {
            "version": "v3.0.0",
            "features": SAFETY_SIGNAL_V3_FEATURES,
            "notes": "Exposure-aware 18-feature patient future 30-day SAE risk model (triage prototype).",
        },
        "safety_signal": {
            "version": "v1.0.0",
            "features": SAFETY_SIGNAL_FEATURES,
            "notes": "Legacy 7-feature patient SAE risk baseline model.",
        },
        "trial_delay": {
            "version": "v1.0.0",
            "features": TRIAL_DELAY_FEATURES,
            "notes": "6-feature trial delay classifier trained on v1 synthetic trials (threshold shift documented on v2.1).",
        },
        "recruitment_shortfall": {
            "version": "v1.0.0",
            "features": RECRUITMENT_FEATURES,
            "notes": "3-feature recruitment shortfall classifier trained on v1 synthetic trials (threshold shift documented on v2.1).",
        },
    }

    def __init__(self) -> None:
        self.pipelines: Dict[str, Any] = {}
        self.metadata: Dict[str, ModelMetadata] = {}
        self.shap_installed: bool = False
        self.shap_error: Optional[str] = None
        self.digital_twin_ready: bool = False

    def initialize(self) -> None:
        self.pipelines.clear()
        self.metadata.clear()

        self.shap_installed = importlib.util.find_spec("shap") is not None
        if not self.shap_installed:
            self.shap_error = "Python package 'shap' is not installed in this environment"
        else:
            self.shap_error = None

        required_twin_files = ["trials.csv", "trial_sites.csv", "research_sites.csv", "visits.csv", "safety_events.csv"]
        self.digital_twin_ready = all((SYNTHETIC_DATA_DIR / f).exists() for f in required_twin_files)

        for model_name, filename in MODEL_FILE_MAP.items():
            spec = self.MODEL_SPECS[model_name]
            artifact_path = Path(MODELS_DIR) / filename
            try:
                pipeline = load_model_pipeline(model_name)
                self.pipelines[model_name] = pipeline
                self.metadata[model_name] = ModelMetadata(
                    model_name=model_name,
                    model_version=spec["version"],
                    artifact_filename=filename,
                    artifact_path=str(artifact_path),
                    loaded=True,
                    pipeline_type=type(pipeline).__name__,
                    expected_features=list(spec["features"]),
                    shap_supported=self.shap_installed,
                    notes=spec["notes"],
                )
            except Exception as exc:
                self.metadata[model_name] = ModelMetadata(
                    model_name=model_name,
                    model_version=spec["version"],
                    artifact_filename=filename,
                    artifact_path=str(artifact_path),
                    loaded=False,
                    expected_features=list(spec["features"]),
                    shap_supported=False,
                    error=str(exc),
                    notes=spec["notes"],
                )

    @property
    def is_ready(self) -> bool:
        return bool(self.metadata) and all(m.loaded for m in self.metadata.values())

    def get_model_status_list(self) -> List[Dict[str, Any]]:
        return [
            {
                "model_name": m.model_name,
                "model_version": m.model_version,
                "artifact_filename": m.artifact_filename,
                "loaded": m.loaded,
                "pipeline_type": m.pipeline_type,
                "feature_count": len(m.expected_features),
                "expected_features": m.expected_features,
                "shap_supported": m.shap_supported,
                "error": m.error,
                "notes": m.notes,
            }
            for m in self.metadata.values()
        ]


model_registry = ModelRegistry()
