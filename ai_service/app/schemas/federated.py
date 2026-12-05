"""Pydantic schemas for Federated Learning local FedAvg simulation."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class FederatedSimulateRequest(BaseModel):
    client_site_ids: List[str] = Field(
        default_factory=lambda: ["SITE_001", "SITE_002", "SITE_003", "SITE_004", "SITE_005"],
        min_length=2,
        max_length=15,
    )
    num_rounds: int = Field(5, ge=1, le=20)


class FederatedSimulationResponse(BaseModel):
    request_id: str
    experiment_id: str
    task: str
    algorithm: str
    communication_rounds: int
    participating_sites_count: int
    total_local_samples: int
    held_out_test_samples: int
    client_breakdown: List[Dict[str, Any]]
    baseline_comparison: Dict[str, Any]
    rounds_history: List[Dict[str, Any]]
    simulated_at: str
    disclaimer: str
