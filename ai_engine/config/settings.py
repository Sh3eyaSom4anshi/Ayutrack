"""AyuTrack AI Engine - Global Configuration & Settings.

Centralizes paths, model feature definitions, risk thresholds, and database connection settings.
"""

import os
from pathlib import Path

# Paths
CONFIG_DIR = Path(__file__).resolve().parent
AI_ENGINE_ROOT = CONFIG_DIR.parent
PROJECT_ROOT = AI_ENGINE_ROOT.parent

DATA_DIR = AI_ENGINE_ROOT / "data"
SYNTHETIC_DATA_DIR = DATA_DIR / "synthetic"
SYNTHETIC_V3_DATA_DIR = DATA_DIR / "synthetic_v3"
PROCESSED_DATA_DIR = DATA_DIR / "processed"
MODELS_DIR = AI_ENGINE_ROOT / "models"
RESULTS_DIR = AI_ENGINE_ROOT / "results"
XAI_DIR = RESULTS_DIR / "xai"

# Ensure runtime directories exist
for path in [MODELS_DIR, XAI_DIR, PROCESSED_DATA_DIR]:
    path.mkdir(parents=True, exist_ok=True)

# Model File Names
TRIAL_DELAY_MODEL_NAME = "trial_delay_model.pkl"
RECRUITMENT_MODEL_NAME = "recruitment_shortfall_model.pkl"
SAFETY_SIGNAL_MODEL_NAME = "safety_signal_model.pkl"
SAFETY_SIGNAL_V3_MODEL_NAME = "safety_signal_v3_model.pkl"

# Model Expected Features (Strict Ordering Required by Scikit-Learn Pipelines)
TRIAL_DELAY_FEATURES = [
    "recruitment_rate",
    "number_of_sites",
    "mean_site_activation_delay",
    "protocol_deviations",
    "visit_completion_rate",
    "overdue_visits"
]

RECRUITMENT_FEATURES = [
    "recruitment_rate",
    "number_of_sites",
    "mean_site_activation_delay"
]

SAFETY_SIGNAL_FEATURES = [
    "age",
    "medical_history_score",
    "previous_adverse_events",
    "previous_serious_events",
    "visit_missed_count",
    "days_since_last_visit",
    "current_medication_risk"
]

SAFETY_SIGNAL_V3_NUMERIC_FEATURES = SAFETY_SIGNAL_FEATURES + [
    "is_exposed_at_pred_date",
    "actual_dose",
    "exposure_duration_days",
    "prior_dose_modification",
    "prior_treatment_interruption",
    "concomitant_medication_count",
    "is_control_or_placebo"
]

SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES = [
    "product_category",
    "formulation_type",
    "administration_route",
    "frequency"
]

SAFETY_SIGNAL_V3_FEATURES = SAFETY_SIGNAL_V3_NUMERIC_FEATURES + SAFETY_SIGNAL_V3_CATEGORICAL_FEATURES

# Numerical validation ranges for features (min_val, max_val)
FEATURE_VALIDATION_BOUNDS = {
    # Trial level
    "recruitment_rate": (0.0, 1.0),
    "number_of_sites": (1, 100),
    "mean_site_activation_delay": (0.0, 365.0),
    "protocol_deviations": (0, 1000),
    "visit_completion_rate": (0.0, 1.0),
    "overdue_visits": (0, 100000),
    # Participant level
    "age": (0, 120),
    "medical_history_score": (0, 50),
    "previous_adverse_events": (0, 500),
    "previous_serious_events": (0, 100),
    "visit_missed_count": (0, 50),
    "days_since_last_visit": (0, 3650),
    "current_medication_risk": (0, 1),
    # v3 Exposure level
    "is_exposed_at_pred_date": (0, 1),
    "actual_dose": (0.0, 100000.0),
    "exposure_duration_days": (0, 3650),
    "prior_dose_modification": (0, 1),
    "prior_treatment_interruption": (0, 1),
    "concomitant_medication_count": (0, 50),
    "is_control_or_placebo": (0, 1)
}

# Heuristic Risk Score Categories & Thresholds
# Note: These are synthetic prototype risk thresholds and are NOT clinically validated cutoffs.
RISK_THRESHOLDS = {
    "low_cutoff": 40.0,
    "medium_cutoff": 70.0
}

# Feature Human-Readable Descriptions for Explainable AI (SHAP)
FEATURE_DESCRIPTIONS = {
    "recruitment_rate": "Recruitment rate",
    "number_of_sites": "Number of active trial sites",
    "mean_site_activation_delay": "Average site activation delay (days)",
    "protocol_deviations": "Total protocol deviations",
    "visit_completion_rate": "Monitoring visit completion rate",
    "overdue_visits": "Total overdue monitoring visits",
    "age": "Participant age",
    "medical_history_score": "Medical history risk score",
    "previous_adverse_events": "Previous adverse events count",
    "previous_serious_events": "Previous serious adverse events count",
    "visit_missed_count": "Missed visits count",
    "days_since_last_visit": "Days elapsed since last completed visit",
    "current_medication_risk": "Medication regimen risk score",
    "is_exposed_at_pred_date": "Prior investigational product exposure status",
    "actual_dose": "Administered investigational dose",
    "exposure_duration_days": "Cumulative treatment exposure duration (days)",
    "prior_dose_modification": "Prior dose modification indicator",
    "prior_treatment_interruption": "Prior treatment interruption indicator",
    "concomitant_medication_count": "Active concomitant medications count",
    "is_control_or_placebo": "Control or placebo arm assignment",
    "product_category": "Investigational product category",
    "formulation_type": "Medicine formulation type",
    "administration_route": "Route of administration",
    "frequency": "Dosing frequency"
}

# Database Configuration (Loaded from Environment Variables)
DB_HOST = os.getenv("AYUTRACK_DB_HOST", "localhost")
DB_PORT = int(os.getenv("AYUTRACK_DB_PORT", "3306"))
DB_USER = os.getenv("AYUTRACK_DB_USER", "ayutrack_user")
DB_PASSWORD = os.getenv("AYUTRACK_DB_PASSWORD", "")
DB_NAME = os.getenv("AYUTRACK_DB_NAME", "ayutrack_ctms")
DB_DRIVER = os.getenv("AYUTRACK_DB_DRIVER", "pymysql")

def get_database_url() -> str:
    """Generate SQLAlchemy connection URL from environment variables."""
    pwd = f":{DB_PASSWORD}" if DB_PASSWORD else ""
    return f"mysql+{DB_DRIVER}://{DB_USER}{pwd}@{DB_HOST}:{DB_PORT}/{DB_NAME}?charset=utf8mb4"

