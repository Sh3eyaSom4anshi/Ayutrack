"""AyuTrack Independent FastAPI AI Microservice."""

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import sys
from pathlib import Path
import uuid
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

# Guarantee repository root is importable when started directly
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_service.app.api.routes import digital_twin, federated, health, predictions
from ai_service.app.core.config import get_settings
from ai_service.app.core.model_registry import model_registry


@asynccontextmanager
async def lifespan(_: FastAPI):
    model_registry.initialize()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        description=(
            "Independent AI/ML inference microservice wrapping preserved AyuTrack models, "
            "SHAP explainability, Operational Digital Twin, and FedAvg simulation."
        ),
        version=settings.app_version,
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error_code": f"HTTP_{exc.status_code}",
                "message": str(exc.detail),
                "request_id": request_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        return JSONResponse(
            status_code=422,
            content={
                "success": False,
                "error_code": "VALIDATION_ERROR",
                "message": "Input payload failed schema validation",
                "details": {"errors": exc.errors()},
                "request_id": request_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "error_code": "INTERNAL_AI_ERROR",
                "message": "Unexpected AI service error",
                "request_id": request_id,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
        )

    app.include_router(health.router)
    app.include_router(predictions.router)
    app.include_router(digital_twin.router)
    app.include_router(federated.router)
    return app


app = create_app()
