"""Digital Twin and What-If Simulation routes."""

from fastapi import APIRouter, HTTPException, status

from ai_service.app.api.dependencies import require_internal_auth
from ai_service.app.schemas.digital_twin import (
    DigitalTwinResponse,
    LiveDigitalTwinComputeRequest,
    WhatIfSimulationRequest,
    WhatIfSimulationResponse,
)
from ai_service.app.services import digital_twin_service

router = APIRouter(prefix="/api/v1/ai/digital-twin", tags=["Digital Twin"])


@router.get("/trials/{trial_id}", response_model=DigitalTwinResponse)
def get_synthetic_trial_twin(trial_id: str, request_id: str = require_internal_auth) -> DigitalTwinResponse:
    try:
        return digital_twin_service.get_synthetic_twin(trial_id, request_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.post("/compute", response_model=DigitalTwinResponse)
def compute_live_trial_twin(
    payload: LiveDigitalTwinComputeRequest,
    request_id: str = require_internal_auth,
) -> DigitalTwinResponse:
    return digital_twin_service.compute_live_twin(payload, request_id)


@router.post("/simulate", response_model=WhatIfSimulationResponse)
def simulate_what_if(
    payload: WhatIfSimulationRequest,
    request_id: str = require_internal_auth,
) -> WhatIfSimulationResponse:
    try:
        return digital_twin_service.simulate_what_if(payload, request_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
