"""Health, Readiness, and Model Catalog endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter, Request, status
from fastapi.responses import JSONResponse

from ai_service.app.api.dependencies import require_internal_auth
from ai_service.app.core.config import get_settings
from ai_service.app.core.model_registry import model_registry
from ai_service.app.schemas.common import (
    HealthResponse,
    ModelStatusItem,
    ModelsCatalogResponse,
    ReadinessResponse,
)

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="UP",
        service=settings.app_name,
        version=settings.app_version,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/ready", response_model=ReadinessResponse, tags=["System"])
def readiness_check():
    settings = get_settings()
    models = [ModelStatusItem(**m) for m in model_registry.get_model_status_list()]
    loaded_count = sum(1 for m in models if m.loaded)
    ready = model_registry.is_ready
    payload = ReadinessResponse(
        ready=ready,
        service=settings.app_name,
        version=settings.app_version,
        models_loaded=loaded_count,
        models_total=len(models),
        shap_available=model_registry.shap_installed,
        digital_twin_ready=model_registry.digital_twin_ready,
        details=models,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
    if not ready:
        return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=payload.model_dump())
    return payload


@router.get("/api/v1/ai/models", response_model=ModelsCatalogResponse, tags=["Models"])
def list_models(request: Request, request_id: str = require_internal_auth) -> ModelsCatalogResponse:
    settings = get_settings()
    models = [ModelStatusItem(**m) for m in model_registry.get_model_status_list()]
    return ModelsCatalogResponse(
        service=settings.app_name,
        shap_available=model_registry.shap_installed,
        models=models,
        request_id=request_id or getattr(request.state, "request_id", ""),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
