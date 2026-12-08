"""Prediction and SHAP explanation routes."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status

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
@router.get("/synthetic-trials")
def get_synthetic_trials(
    request_id: str = require_internal_auth,
):
    try:
        return prediction_service.get_synthetic_trials()
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(exc),
        )


@router.post("/synthetic-trials/{trial_id}/trial-delay/predict", response_model=PredictionResponse)
def predict_synthetic_trial(
    trial_id: str,
    include_explanation: bool = True,
    top_n_explanations: int = 3,
    request_id: str = require_internal_auth,
) -> PredictionResponse:
    try:
        return prediction_service.predict_synthetic_trial(
            trial_id=trial_id,
            include_explanation=include_explanation,
            top_n_explanations=top_n_explanations,
            request_id=request_id,
        )
    except ValueError as exc:
        status_code = (
            status.HTTP_404_NOT_FOUND
            if "not found" in str(exc).lower()
            else status.HTTP_422_UNPROCESSABLE_ENTITY
        )
        raise HTTPException(
            status_code=status_code,
            detail=str(exc),
        )
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
    except ModelUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )


@router.post("/synthetic-trials/{trial_id}/recruitment/predict", response_model=PredictionResponse)
def predict_synthetic_recruitment(
    trial_id: str,
    include_explanation: bool = True,
    top_n_explanations: int = 3,
    request_id: str = require_internal_auth,
) -> PredictionResponse:
    try:
        return prediction_service.predict_synthetic_recruitment(
            trial_id=trial_id,
            include_explanation=include_explanation,
            top_n_explanations=top_n_explanations,
            request_id=request_id,
        )
    except ValueError as exc:
        status_code = (
            status.HTTP_404_NOT_FOUND
            if "not found" in str(exc).lower()
            else status.HTTP_422_UNPROCESSABLE_ENTITY
        )
        raise HTTPException(status_code=status_code, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))


@router.get("/synthetic-patients")
def get_synthetic_patients(
    trial_id: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    request_id: str = require_internal_auth,
):
    try:
        return prediction_service.get_synthetic_patients(trial_id=trial_id, limit=limit)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc))


@router.post("/synthetic-patients/{participant_id}/sae-risk/predict", response_model=PredictionResponse)
def predict_synthetic_patient_sae_risk(
    participant_id: str,
    model_name: str = Query(default="safety_signal_v3"),
    include_explanation: bool = True,
    top_n_explanations: int = 5,
    request_id: str = require_internal_auth,
) -> PredictionResponse:
    try:
        return prediction_service.predict_synthetic_sae_risk(
            participant_id=participant_id,
            model_name=model_name,
            include_explanation=include_explanation,
            top_n_explanations=top_n_explanations,
            request_id=request_id,
        )
    except ValueError as exc:
        status_code = (
            status.HTTP_404_NOT_FOUND
            if "not found" in str(exc).lower()
            else status.HTTP_422_UNPROCESSABLE_ENTITY
        )
        raise HTTPException(status_code=status_code, detail=str(exc))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc))