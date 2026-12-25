"""Service layer for Digital Twin and What-If simulations."""

from datetime import datetime, timezone
from ai_service.app.integrations.ai_engine_adapter import ai_adapter
from ai_service.app.schemas.digital_twin import (
    DigitalTwinResponse,
    LiveDigitalTwinComputeRequest,
    WhatIfSimulationRequest,
    WhatIfSimulationResponse,
)


def get_synthetic_twin(trial_id: str, request_id: str) -> DigitalTwinResponse:
    data = ai_adapter.get_synthetic_trial_twin(trial_id)
    return DigitalTwinResponse(
        request_id=request_id,
        trial_id=trial_id,
        source="ai_engine_synthetic_csv",
        data=data,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


def compute_live_twin(req: LiveDigitalTwinComputeRequest, request_id: str) -> DigitalTwinResponse:
    data = ai_adapter.compute_live_trial_twin(req.model_dump())
    return DigitalTwinResponse(
        request_id=request_id,
        trial_id=req.trial_code,
        source="mysql_live_kpis",
        data=data,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


def simulate_what_if(req: WhatIfSimulationRequest, request_id: str) -> WhatIfSimulationResponse:
    if req.live_metrics is not None:
        res = ai_adapter.simulate_what_if_live(
            metrics=req.live_metrics.model_dump(),
            recruitment_boost_pct=req.recruitment_boost_pct,
            overdue_reduction_pct=req.overdue_reduction_pct,
            add_tier1_sites=req.add_tier1_sites,
        )
    else:
        res = ai_adapter.simulate_what_if(
            trial_id=req.trial_id,
            recruitment_boost_pct=req.recruitment_boost_pct,
            overdue_reduction_pct=req.overdue_reduction_pct,
            add_tier1_sites=req.add_tier1_sites,
        )
    return WhatIfSimulationResponse(
        request_id=request_id,
        trial_id=res["trial_id"],
        scenario=res["scenario"],
        baseline=res["baseline"],
        simulated=res["simulated"],
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
