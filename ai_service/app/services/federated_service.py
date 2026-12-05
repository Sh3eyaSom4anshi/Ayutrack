"""Service layer for Federated Learning local FedAvg simulation."""

from ai_service.app.integrations.ai_engine_adapter import ai_adapter
from ai_service.app.schemas.federated import FederatedSimulateRequest, FederatedSimulationResponse


def simulate_federated_learning(req: FederatedSimulateRequest, request_id: str) -> FederatedSimulationResponse:
    res = ai_adapter.run_federated_simulation(req.client_site_ids, req.num_rounds)
    return FederatedSimulationResponse(request_id=request_id, **res)


def latest_federated_results(request_id: str) -> FederatedSimulationResponse:
    res = ai_adapter.get_latest_federated_results()
    return FederatedSimulationResponse(request_id=request_id, **res)
