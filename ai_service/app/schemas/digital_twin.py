"""Pydantic schemas for Digital Twin and What-If Simulation endpoints."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class LiveDigitalTwinComputeRequest(BaseModel):
    trial_code: str = Field(..., min_length=1, max_length=64)
    trial_title: str = Field(..., min_length=1, max_length=255)
    planned_participants: int = Field(..., ge=0)
    enrolled_participants: int = Field(..., ge=0)
    recruitment_rate: float = Field(..., ge=0.0, le=1.0)
    active_sites: int = Field(..., ge=0)
    visit_completion_rate: float = Field(..., ge=0.0, le=1.0)
    total_visits: int = Field(..., ge=0)
    overdue_visits: int = Field(..., ge=0)
    protocol_deviations: int = Field(..., ge=0)
    mean_site_activation_delay: float = Field(..., ge=0.0)
    adverse_events_count: int = Field(0, ge=0)
    serious_adverse_events: int = Field(0, ge=0)


class WhatIfSimulationRequest(BaseModel):
    trial_id: str = Field(..., min_length=1, max_length=64)
    recruitment_boost_pct: float = Field(0.0, ge=-50.0, le=200.0)
    overdue_reduction_pct: float = Field(0.0, ge=0.0, le=100.0)
    add_tier1_sites: int = Field(0, ge=0, le=10)
    live_metrics: Optional[LiveDigitalTwinComputeRequest] = None


class DigitalTwinResponse(BaseModel):
    request_id: str
    trial_id: str
    source: str
    data: Dict[str, Any]
    timestamp: str


class WhatIfSimulationResponse(BaseModel):
    request_id: str
    trial_id: str
    scenario: Dict[str, Any]
    baseline: Dict[str, Any]
    simulated: Dict[str, Any]
    timestamp: str
