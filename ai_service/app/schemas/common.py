"""Shared response, health, and error schemas for AyuTrack AI Service."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str


class ModelStatusItem(BaseModel):
    model_name: str
    model_version: str
    artifact_filename: str
    loaded: bool
    pipeline_type: Optional[str] = None
    feature_count: int
    expected_features: List[str]
    shap_supported: bool
    error: Optional[str] = None
    notes: Optional[str] = None


class ReadinessResponse(BaseModel):
    ready: bool
    service: str
    version: str
    models_loaded: int
    models_total: int
    shap_available: bool
    digital_twin_ready: bool
    details: List[ModelStatusItem]
    timestamp: str


class ModelsCatalogResponse(BaseModel):
    service: str
    shap_available: bool
    models: List[ModelStatusItem]
    request_id: str
    timestamp: str


class ErrorDetail(BaseModel):
    success: bool = False
    error_code: str
    message: str
    request_id: str
    details: Optional[Dict[str, Any]] = None
    timestamp: str
