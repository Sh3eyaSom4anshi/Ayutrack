"""AyuTrack / AIIA CTMS - REST API Backend.

Exposes production-ready REST endpoints for:
1. Operational Clinical Trial and Site Data
2. Digital Twin KPIs, Historical Milestones, and What-If Simulations
3. Real-Time AI Predictions (Trial Delay, Recruitment Shortfall, Safety Signal)
4. Explainable AI (SHAP) Attribution Statements
5. Regulatory Safety Reporting Deadlines (TrialGuard Safety Compass alignment)
6. Federated Learning Experiment Results
"""

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai_engine.config.settings import (
    SYNTHETIC_DATA_DIR,
    SYNTHETIC_V3_DATA_DIR,
    TRIAL_DELAY_FEATURES,
    RECRUITMENT_FEATURES,
    SAFETY_SIGNAL_FEATURES,
)
from ai_engine.src.digital_twin.twin_engine import DigitalTwinEngine
from ai_engine.src.prediction import (
    predict_trial_delay,
    predict_recruitment_shortfall,
    predict_safety_signal,
    predict_safety_signal_v3,
)
from ai_engine.src.preprocessing.validator import InputValidationError
from ai_engine.src.federated.simulation import run_federated_simulation
from ai_engine.src.database.db_service import get_db_service
import pandas as pd


app = FastAPI(
    title="AyuTrack / AIIA CTMS AI Engine API",
    description="Operational AI & Research Intelligence Engine for Ayurvedic and Clinical Trials",
    version="3.0.0"
)

# Enable CORS for frontend dashboard consumption
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

twin_engine = DigitalTwinEngine()
db_service = get_db_service(force_sqlite=True)


# Pydantic Schemas for Strict Input Validation
class TrialDelayInput(BaseModel):
    record_id: Optional[str] = "TRIAL_INPUT_01"
    recruitment_rate: float = Field(..., ge=0.0, le=1.0, description="Enrolled / Planned ratio")
    number_of_sites: int = Field(..., ge=1, le=50, description="Active trial sites count")
    mean_site_activation_delay: float = Field(..., ge=0.0, le=365.0, description="Mean activation delay in days")
    protocol_deviations: int = Field(..., ge=0, le=1000, description="Total protocol deviations logged")
    visit_completion_rate: float = Field(..., ge=0.0, le=1.0, description="Completed visits ratio")
    overdue_visits: int = Field(..., ge=0, le=10000, description="Count of overdue monitoring visits")
    include_explanation: bool = True


class RecruitmentInput(BaseModel):
    record_id: Optional[str] = "RECRUIT_INPUT_01"
    recruitment_rate: float = Field(..., ge=0.0, le=1.0)
    number_of_sites: int = Field(..., ge=1, le=50)
    mean_site_activation_delay: float = Field(..., ge=0.0, le=365.0)
    include_explanation: bool = True


class SafetySignalInput(BaseModel):
    record_id: Optional[str] = "PATIENT_INPUT_01"
    age: int = Field(..., ge=18, le=100)
    medical_history_score: int = Field(..., ge=0, le=10)
    previous_adverse_events: int = Field(..., ge=0, le=100)
    previous_serious_events: int = Field(..., ge=0, le=20)
    visit_missed_count: int = Field(..., ge=0, le=30)
    days_since_last_visit: int = Field(..., ge=0, le=730)
    current_medication_risk: int = Field(..., ge=0, le=1)
    include_explanation: bool = True


class SafetySignalV3Input(BaseModel):
    record_id: Optional[str] = "PATIENT_V3_INPUT_01"
    age: int = Field(..., ge=0, le=120)
    medical_history_score: int = Field(..., ge=0, le=50)
    previous_adverse_events: int = Field(..., ge=0, le=500)
    previous_serious_events: int = Field(..., ge=0, le=100)
    visit_missed_count: int = Field(..., ge=0, le=50)
    days_since_last_visit: int = Field(..., ge=0, le=3650)
    current_medication_risk: int = Field(..., ge=0, le=1)
    is_exposed_at_pred_date: int = Field(..., ge=0, le=1)
    actual_dose: Optional[float] = Field(None, ge=0.0, le=100000.0)
    exposure_duration_days: int = Field(..., ge=0, le=3650)
    prior_dose_modification: int = Field(..., ge=0, le=1)
    prior_treatment_interruption: int = Field(..., ge=0, le=1)
    concomitant_medication_count: int = Field(..., ge=0, le=50)
    is_control_or_placebo: int = Field(..., ge=0, le=1)
    product_category: str = "Classical_Ayurvedic"
    formulation_type: Optional[str] = "Churna"
    administration_route: Optional[str] = "Oral"
    frequency: Optional[str] = "BID"
    include_explanation: bool = True


class WhatIfInput(BaseModel):
    trial_id: str = "TRIAL_0001"
    recruitment_boost_pct: float = Field(0.0, ge=-50.0, le=200.0)
    overdue_reduction_pct: float = Field(0.0, ge=0.0, le=100.0)
    add_tier1_sites: int = Field(0, ge=0, le=10)


@app.get("/health", tags=["System"])
def health_check():
    """System status and AI model readiness."""
    return {
        "status": "healthy",
        "system": "AyuTrack / AIIA CTMS AI Engine",
        "version": "3.0.0",
        "database": "SQLite (Local Dual-Engine)" if db_service.is_sqlite else "MySQL (Production)",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "disclaimer": "Synthetic prototype AI engine. Not intended for direct clinical decision making."
    }


@app.get("/api/v1/trials", tags=["Clinical Trials"])
def list_trials(limit: int = Query(25, ge=1, le=300)):
    """Retrieve overview list of clinical trials with key progress indicators."""
    df = pd.read_csv(SYNTHETIC_DATA_DIR / "trials.csv", nrows=limit)
    records = df[["trial_id", "trial_title", "phase", "therapeutic_area", "planned_participants", "enrolled_participants", "recruitment_rate", "number_of_sites", "visit_completion_rate", "adverse_events", "trial_delay", "recruitment_shortfall"]].to_dict(orient="records")
    return {"total": len(records), "trials": records}


@app.get("/api/v1/trials/{trial_id}/digital-twin", tags=["Digital Twin"])
def get_trial_digital_twin(trial_id: str):
    """Retrieve live operational Digital Twin, site breakdown, and longitudinal milestones."""
    try:
        return twin_engine.get_trial_twin(trial_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/api/v1/digital-twin/what-if", tags=["Digital Twin"])
def simulate_what_if(payload: WhatIfInput):
    """Simulate operational intervention (recruitment boost, site addition, adherence push)."""
    try:
        return twin_engine.simulate_what_if_scenario(
            trial_id=payload.trial_id,
            recruitment_boost_pct=payload.recruitment_boost_pct,
            overdue_reduction_pct=payload.overdue_reduction_pct,
            add_tier1_sites=payload.add_tier1_sites
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@app.post("/api/v1/predict/trial-delay", tags=["Risk Prediction"])
def predict_delay_endpoint(payload: TrialDelayInput):
    """Predict clinical study delay risk score and SHAP explanations."""
    data = payload.model_dump()
    inc_exp = data.pop("include_explanation", True)
    try:
        return predict_trial_delay(data, include_explanation=inc_exp)
    except InputValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/v1/predict/recruitment-shortfall", tags=["Risk Prediction"])
def predict_recruitment_endpoint(payload: RecruitmentInput):
    """Predict trial recruitment shortfall risk score and explanations."""
    data = payload.model_dump()
    inc_exp = data.pop("include_explanation", True)
    try:
        return predict_recruitment_shortfall(data, include_explanation=inc_exp)
    except InputValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/v1/predict/safety-signal", tags=["Risk Prediction"])
def predict_safety_endpoint(payload: SafetySignalInput):
    """Predict patient future SAE risk estimate (v1 baseline 7-feature model)."""
    data = payload.model_dump()
    inc_exp = data.pop("include_explanation", True)
    try:
        return predict_safety_signal(data, include_explanation=inc_exp)
    except InputValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.post("/api/v1/predict/safety-signal-v3", tags=["Risk Prediction"])
def predict_safety_v3_endpoint(payload: SafetySignalV3Input):
    """Predict patient future SAE risk estimate (v3 exposure-aware model + SHAP)."""
    data = payload.model_dump()
    inc_exp = data.pop("include_explanation", True)
    try:
        return predict_safety_signal_v3(data, include_explanation=inc_exp)
    except InputValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/api/v1/products", tags=["Clinical Medicine & Exposure (v3)"])
def list_investigational_products():
    """Retrieve synthetic investigational products and their multi-ingredient compositions."""
    prod_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "investigational_products.csv")
    ing_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "formulation_ingredients.csv")
    products = prod_df.astype(object).fillna("Unknown").to_dict(orient="records")
    for p in products:
        p_ings = ing_df[ing_df["product_id"] == p["product_id"]].astype(object).fillna("Unknown")
        p["ingredients"] = p_ings.to_dict(orient="records")
    return {"total_products": len(products), "is_synthetic": True, "products": products}


@app.get("/api/v1/trials/{trial_id}/treatment-arms", tags=["Clinical Medicine & Exposure (v3)"])
def get_trial_treatment_arms(trial_id: str):
    """Retrieve planned treatment arms and investigational products for a clinical trial."""
    arms_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "treatment_arms.csv")
    trial_arms = arms_df[arms_df["trial_id"] == trial_id]
    if trial_arms.empty:
        raise HTTPException(status_code=404, detail=f"No treatment arms found for trial '{trial_id}'.")
    return {"trial_id": trial_id, "is_synthetic": True, "treatment_arms": trial_arms.astype(object).fillna("Unknown").to_dict(orient="records")}


@app.get("/api/v1/participants/{participant_id}/clinical-profile", tags=["Clinical Medicine & Exposure (v3)"])
def get_participant_clinical_profile(participant_id: str):
    """Retrieve participant exposure, concomitant meds, adverse events, and simulated causality assessments."""
    parts_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "participants.csv", low_memory=False)
    part_row = parts_df[parts_df["participant_id"] == participant_id]
    if part_row.empty:
        raise HTTPException(status_code=404, detail=f"Participant '{participant_id}' not found.")

    exp_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "patient_treatment_exposure.csv", low_memory=False)
    cm_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "concomitant_medications.csv", low_memory=False)
    ae_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "adverse_events_v3.csv", low_memory=False)
    caus_df = pd.read_csv(SYNTHETIC_V3_DATA_DIR / "causality_assessments.csv", low_memory=False)

    p_exp = exp_df[exp_df["participant_id"] == participant_id].astype(object).fillna("").to_dict(orient="records")
    p_cm = cm_df[cm_df["participant_id"] == participant_id].astype(object).fillna("").to_dict(orient="records")
    p_ae = ae_df[ae_df["participant_id"] == participant_id].astype(object).fillna("").to_dict(orient="records")
    ae_ids = [r["adverse_event_id"] for r in p_ae]
    p_caus = caus_df[caus_df["adverse_event_id"].isin(ae_ids)].astype(object).fillna("").to_dict(orient="records")

    return {
        "participant": part_row.iloc[0].astype(object).fillna("").to_dict(),
        "treatment_exposures": p_exp,
        "concomitant_medications": p_cm,
        "adverse_events": p_ae,
        "simulated_causality_assessments": p_caus,
        "disclaimer": "All clinical records and causality labels are synthetic demonstration data.",
    }


@app.get("/api/v1/safety/deadlines", tags=["Safety & TrialGuard Alignment"])
def get_safety_deadlines(limit: int = 20):
    """Retrieve regulatory SAE reporting deadlines matching TrialGuard Safety Compass workflow."""
    df = pd.read_csv(SYNTHETIC_DATA_DIR / "safety_events.csv", low_memory=False)
    serious_events = df[df["is_serious"] == True].head(limit)
    return {
        "tracked_serious_adverse_events": len(serious_events),
        "events": serious_events[["event_id", "trial_id", "site_id", "participant_id", "event_date", "event_type", "severity", "reporting_deadline", "reporting_status"]].to_dict(orient="records")
    }


@app.get("/api/v1/federated/results", tags=["Federated Learning"])
def get_federated_results():
    """Retrieve latest multi-site Federated Learning experiment results."""
    res_path = Path(__file__).resolve().parents[2] / "results" / "federated_experiment_results.json"
    if not res_path.exists():
        return run_federated_simulation()
    with open(res_path, "r", encoding="utf-8") as f:
        return json.load(f)
