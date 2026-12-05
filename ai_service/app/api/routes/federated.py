"""Federated Learning local simulation routes."""

from fastapi import APIRouter

from ai_service.app.api.dependencies import require_internal_auth
from ai_service.app.schemas.federated import FederatedSimulateRequest, FederatedSimulationResponse
from ai_service.app.services import federated_service

router = APIRouter(prefix="/api/v1/ai/federated-learning", tags=["Federated Learning"])


@router.post("/simulate", response_model=FederatedSimulationResponse)
def run_federated_simulation(
    payload: FederatedSimulateRequest,
    request_id: str = require_internal_auth,
) -> FederatedSimulationResponse:
    return federated_service.simulate_federated_learning(payload, request_id)


@router.get("/results", response_model=FederatedSimulationResponse)
def get_federated_results(request_id: str = require_internal_auth) -> FederatedSimulationResponse:
    return federated_service.latest_federated_results(request_id)
