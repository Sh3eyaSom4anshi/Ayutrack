"""Strict Pydantic v2 request/response contracts matching ai_engine models."""

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ProductCategoryEnum(str, Enum):
    CLASSICAL_AYURVEDIC = "Classical_Ayurvedic"
    STANDARDIZED_HERBAL_EXTRACT = "Standardized_Herbal_Extract"
    HERBO_MINERAL = "Herbo_Mineral"
    COMPARATOR = "Comparator"
    PLACEBO = "Placebo"
    UNEXPOSED = "Unexposed"


class SupportedModelEnum(str, Enum):
    SAFETY_SIGNAL_V3 = "safety_signal_v3"
    SAFETY_SIGNAL = "safety_signal"
    TRIAL_DELAY = "trial_delay"
    RECRUITMENT_SHORTFALL = "recruitment_shortfall"


class SaeRiskV3Request(BaseModel):
    record_id: str = Field(..., min_length=1, max_length=128)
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
    product_category: ProductCategoryEnum
    formulation_type: Optional[str] = Field(None, max_length=100)
    administration_route: Optional[str] = Field(None, max_length=100)
    frequency: Optional[str] = Field(None, max_length=100)
    prediction_horizon_days: int = Field(30, ge=1, le=365)
    include_explanation: bool = True
    top_n_explanations: int = Field(5, ge=1, le=18)


class SaeRiskV1Request(BaseModel):
    record_id: str = Field(..., min_length=1, max_length=128)
    age: int = Field(..., ge=0, le=120)
    medical_history_score: int = Field(..., ge=0, le=50)
    previous_adverse_events: int = Field(..., ge=0, le=500)
    previous_serious_events: int = Field(..., ge=0, le=100)
    visit_missed_count: int = Field(..., ge=0, le=50)
    days_since_last_visit: int = Field(..., ge=0, le=3650)
    current_medication_risk: int = Field(..., ge=0, le=1)
    include_explanation: bool = True
    top_n_explanations: int = Field(3, ge=1, le=7)


class TrialDelayRequest(BaseModel):
    record_id: str = Field(..., min_length=1, max_length=128)
    recruitment_rate: float = Field(..., ge=0.0, le=1.0)
    number_of_sites: int = Field(..., ge=1, le=100)
    mean_site_activation_delay: float = Field(..., ge=0.0, le=365.0)
    protocol_deviations: int = Field(..., ge=0, le=1000)
    visit_completion_rate: float = Field(..., ge=0.0, le=1.0)
    overdue_visits: int = Field(..., ge=0, le=100000)
    include_explanation: bool = True
    top_n_explanations: int = Field(3, ge=1, le=6)


class RecruitmentShortfallRequest(BaseModel):
    record_id: str = Field(..., min_length=1, max_length=128)
    recruitment_rate: float = Field(..., ge=0.0, le=1.0)
    number_of_sites: int = Field(..., ge=1, le=100)
    mean_site_activation_delay: float = Field(..., ge=0.0, le=365.0)
    include_explanation: bool = True
    top_n_explanations: int = Field(3, ge=1, le=3)


class FeatureContribution(BaseModel):
    feature: str
    description: str
    value: Any
    shap_value: float
    direction: str


class PredictionResponse(BaseModel):
    request_id: str
    record_id: str
    model_name: str
    model_version: str
    prediction_type: str
    prediction_horizon_days: Optional[int] = None
    predicted_class: int
    predicted_probability: float
    risk_score: float
    risk_category: str
    shap_available: bool
    explanation: List[str]
    feature_contributions: List[FeatureContribution] = Field(default_factory=list)
    disclaimer: str
    timestamp: str


class ShapExplainRequest(BaseModel):
    record_id: str = Field(..., min_length=1, max_length=128)
    model_name: SupportedModelEnum
    features: Dict[str, Any]
    top_n: int = Field(5, ge=1, le=18)


class ShapExplainResponse(BaseModel):
    request_id: str
    record_id: str
    model_name: str
    model_version: str
    explanation: List[str]
    feature_contributions: List[FeatureContribution]
    explanation_method: str
    disclaimer: str
    timestamp: str
