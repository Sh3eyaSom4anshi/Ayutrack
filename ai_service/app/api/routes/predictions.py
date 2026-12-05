"""Prediction and SHAP explanation routes."""

from fastapi import APIRouter, HTTPException, status

from ai_engine.src.preprocessing.validator import InputValidationError
from ai_service.app.api.dependencies import require_internal_auth
from ai_service.app.integrations.ai_engine_adapter import ModelUnavailableError
from ai_service.app.schemas.prediction import (
    PredictionResponse,
    RecruitmentShortfallRequest,
    SaeRiskV1Request,
    SaeRiskV3Request,
    ShapExplainRequest,
    ShapExplainResponse,
    TrialDelayRequest,
)
from ai_service.app.services import prediction_service

router = APIRouter(prefix="/api/v1/ai", tags=["AI Predictions & Explainability"])


@router.post("/sae-risk/predict", response_model=PredictionResponse)
def predict_sae_risk_v3(payload: SaeRiskV3Request, request_id: str = require_internal_auth) -> PredictionResponse:
    try:
        return prediction_service.predict_sae_v3(payload, request_id)
    except InputValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))


@router.post("/sae-risk/v1/predict", response_model=PredictionResponse)
def predict_sae_risk_v1(payload: SaeRiskV1Request, request_id: str = require_internal_auth) -> PredictionResponse:
    try:
        return prediction_service.predict_sae_v1(payload, request_id)
    except InputValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))


@router.post("/trial-delay/predict", response_model=PredictionResponse)
def predict_trial_delay(payload: TrialDelayRequest, request_id: str = require_internal_auth) -> PredictionResponse:
    try:
        return prediction_service.predict_trial_delay(payload, request_id)
    except InputValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))


@router.post("/recruitment/predict", response_model=PredictionResponse)
def predict_recruitment(payload: RecruitmentShortfallRequest, request_id: str = require_internal_auth) -> PredictionResponse:
    try:
        return prediction_service.predict_recruitment(payload, request_id)
    except InputValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))


@router.post("/shap/explain", response_model=ShapExplainResponse)
def explain_prediction(payload: ShapExplainRequest, request_id: str = require_internal_auth) -> ShapExplainResponse:
    try:
        return prediction_service.explain_with_shap(payload, request_id)
    except InputValidationError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
