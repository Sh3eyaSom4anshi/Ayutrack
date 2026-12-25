"""Pytest suite for AyuTrack FastAPI AI Service (real model inference + failure tests)."""

import sys
from pathlib import Path
from fastapi.testclient import TestClient
import pytest

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_service.app.core.config import get_settings  # noqa: E402
from ai_service.app.core.model_registry import model_registry  # noqa: E402
from ai_service.app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def auth_headers():
    token = get_settings().internal_service_token
    return {
        "Authorization": f"Bearer {token}",
        "X-Request-ID": "pytest-req-001",
    }


def test_health_and_readiness(client):
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "UP"

    ready = client.get("/ready")
    assert ready.status_code == 200
    body = ready.json()
    assert body["ready"] is True
    assert body["models_loaded"] == 4
    assert body["shap_available"] is True
    assert body["digital_twin_ready"] is True


def test_internal_auth_enforcement(client, auth_headers):
    # Missing Bearer header -> 401
    r1 = client.get("/api/v1/ai/models")
    assert r1.status_code == 401

    # Wrong token -> 403
    r2 = client.get("/api/v1/ai/models", headers={"Authorization": "Bearer wrong-token"})
    assert r2.status_code == 403

    # Valid token -> 200 + propagated X-Request-ID
    r3 = client.get("/api/v1/ai/models", headers=auth_headers)
    assert r3.status_code == 200
    assert r3.headers.get("X-Request-ID") == "pytest-req-001"
    assert len(r3.json()["models"]) == 4


def test_sae_v3_real_model_inference_and_shap(client, auth_headers):
    payload = {
        "record_id": "SITE_001_TRIAL_0002_P001",
        "age": 21,
        "medical_history_score": 5,
        "previous_adverse_events": 0,
        "previous_serious_events": 0,
        "visit_missed_count": 0,
        "days_since_last_visit": 3,
        "current_medication_risk": 1,
        "is_exposed_at_pred_date": 1,
        "actual_dose": 500.0,
        "exposure_duration_days": 38,
        "prior_dose_modification": 0,
        "prior_treatment_interruption": 0,
        "concomitant_medication_count": 3,
        "is_control_or_placebo": 0,
        "product_category": "Herbo_Mineral",
        "formulation_type": "Vati",
        "administration_route": "Oral",
        "frequency": "BID",
        "prediction_horizon_days": 30,
        "include_explanation": True,
        "top_n_explanations": 5,
    }
    resp = client.post("/api/v1/ai/sae-risk/predict", json=payload, headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["request_id"] == "pytest-req-001"
    assert data["model_name"] == "safety_signal_v3"
    assert data["predicted_class"] in (0, 1)
    assert 0.0 <= data["predicted_probability"] <= 1.0
    assert 0.0 <= data["risk_score"] <= 100.0
    assert data["risk_category"] in ("Low", "Medium", "High")
    assert data["shap_available"] is True
    assert len(data["explanation"]) == 5
    assert len(data["feature_contributions"]) == 5


def test_sae_v1_trial_delay_and_recruitment_predictions(client, auth_headers):
    v1_resp = client.post(
        "/api/v1/ai/sae-risk/v1/predict",
        json={
            "record_id": "P_V1_01",
            "age": 55,
            "medical_history_score": 3,
            "previous_adverse_events": 1,
            "previous_serious_events": 0,
            "visit_missed_count": 1,
            "days_since_last_visit": 20,
            "current_medication_risk": 1,
            "include_explanation": True,
        },
        headers=auth_headers,
    )
    assert v1_resp.status_code == 200
    assert v1_resp.json()["model_name"] == "safety_signal"

    td_resp = client.post(
        "/api/v1/ai/trial-delay/predict",
        json={
            "record_id": "TRIAL_0001",
            "recruitment_rate": 0.7365,
            "number_of_sites": 6,
            "mean_site_activation_delay": 29.83,
            "protocol_deviations": 8,
            "visit_completion_rate": 0.8638,
            "overdue_visits": 64,
            "include_explanation": True,
        },
        headers=auth_headers,
    )
    assert td_resp.status_code == 200
    assert td_resp.json()["model_name"] == "trial_delay"

    rec_resp = client.post(
        "/api/v1/ai/recruitment/predict",
        json={
            "record_id": "TRIAL_0001",
            "recruitment_rate": 0.45,
            "number_of_sites": 4,
            "mean_site_activation_delay": 30.0,
            "include_explanation": True,
        },
        headers=auth_headers,
    )
    assert rec_resp.status_code == 200
    assert rec_resp.json()["model_name"] == "recruitment_shortfall"


def test_shap_explain_endpoint(client, auth_headers):
    resp = client.post(
        "/api/v1/ai/shap/explain",
        json={
            "record_id": "SHAP_TEST_01",
            "model_name": "trial_delay",
            "features": {
                "recruitment_rate": 0.75,
                "number_of_sites": 5,
                "mean_site_activation_delay": 15.0,
                "protocol_deviations": 4,
                "visit_completion_rate": 0.90,
                "overdue_visits": 12,
            },
            "top_n": 3,
        },
        headers=auth_headers,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["explanation"]) == 3
    assert len(body["feature_contributions"]) == 3


def test_digital_twin_and_federated_endpoints(client, auth_headers):
    twin = client.get("/api/v1/ai/digital-twin/trials/TRIAL_0001", headers=auth_headers)
    assert twin.status_code == 200
    assert twin.json()["data"]["trial_id"] == "TRIAL_0001"

    missing_twin = client.get("/api/v1/ai/digital-twin/trials/TRIAL_DOES_NOT_EXIST", headers=auth_headers)
    assert missing_twin.status_code == 404

    live_twin = client.post(
        "/api/v1/ai/digital-twin/compute",
        json={
            "trial_code": "TRIAL_LIVE_01",
            "trial_title": "Live MySQL Trial",
            "planned_participants": 100,
            "enrolled_participants": 80,
            "recruitment_rate": 0.80,
            "active_sites": 4,
            "visit_completion_rate": 0.90,
            "total_visits": 200,
            "overdue_visits": 10,
            "protocol_deviations": 2,
            "mean_site_activation_delay": 10.0,
            "adverse_events_count": 5,
            "serious_adverse_events": 1,
        },
        headers=auth_headers,
    )
    assert live_twin.status_code == 200
    assert 0.0 <= live_twin.json()["data"]["summary_kpis"]["health_score"] <= 100.0

    what_if = client.post(
        "/api/v1/ai/digital-twin/simulate",
        json={"trial_id": "TRIAL_0001", "recruitment_boost_pct": 15.0, "overdue_reduction_pct": 30.0, "add_tier1_sites": 1},
        headers=auth_headers,
    )
    assert what_if.status_code == 200
    assert what_if.json()["simulated"]["health_score"] >= what_if.json()["baseline"]["health_score"]

    live_what_if = client.post(
        "/api/v1/ai/digital-twin/simulate",
        json={
            "trial_id": "TRIAL_LIVE_ONLY_99",
            "recruitment_boost_pct": 20.0,
            "overdue_reduction_pct": 35.0,
            "add_tier1_sites": 2,
            "live_metrics": {
                "trial_code": "TRIAL_LIVE_ONLY_99",
                "trial_title": "Live MySQL What-If Trial",
                "planned_participants": 100,
                "enrolled_participants": 60,
                "recruitment_rate": 0.60,
                "active_sites": 3,
                "visit_completion_rate": 0.85,
                "total_visits": 120,
                "overdue_visits": 18,
                "protocol_deviations": 4,
                "mean_site_activation_delay": 18.0,
                "adverse_events_count": 3,
                "serious_adverse_events": 0,
            },
        },
        headers=auth_headers,
    )
    assert live_what_if.status_code == 200
    assert live_what_if.json()["trial_id"] == "TRIAL_LIVE_ONLY_99"
    assert live_what_if.json()["simulated"]["health_score"] >= live_what_if.json()["baseline"]["health_score"]

    fed = client.get("/api/v1/ai/federated-learning/results", headers=auth_headers)
    assert fed.status_code == 200
    assert fed.json()["algorithm"] == "Balanced Federated Averaging (FedAvg)"


def test_validation_error_and_model_unavailable_handling(client, auth_headers):
    # Out-of-bounds age -> 422
    bad_resp = client.post(
        "/api/v1/ai/sae-risk/v1/predict",
        json={
            "record_id": "BAD_01",
            "age": 199,
            "medical_history_score": 2,
            "previous_adverse_events": 0,
            "previous_serious_events": 0,
            "visit_missed_count": 0,
            "days_since_last_visit": 10,
            "current_medication_risk": 0,
        },
        headers=auth_headers,
    )
    assert bad_resp.status_code == 422

    # Simulate missing model artifact -> 503 on /ready and prediction route
    saved_pipe = model_registry.pipelines.pop("safety_signal_v3")
    saved_meta_loaded = model_registry.metadata["safety_signal_v3"].loaded
    model_registry.metadata["safety_signal_v3"].loaded = False
    try:
        r_ready = client.get("/ready")
        assert r_ready.status_code == 503
        assert r_ready.json()["ready"] is False

        r_pred = client.post(
            "/api/v1/ai/sae-risk/predict",
            json={
                "record_id": "UNAVAIL_01",
                "age": 40,
                "medical_history_score": 2,
                "previous_adverse_events": 0,
                "previous_serious_events": 0,
                "visit_missed_count": 0,
                "days_since_last_visit": 5,
                "current_medication_risk": 0,
                "is_exposed_at_pred_date": 1,
                "actual_dose": 250.0,
                "exposure_duration_days": 14,
                "prior_dose_modification": 0,
                "prior_treatment_interruption": 0,
                "concomitant_medication_count": 0,
                "is_control_or_placebo": 0,
                "product_category": "Classical_Ayurvedic",
            },
            headers=auth_headers,
        )
        assert r_pred.status_code == 503
    finally:
        model_registry.pipelines["safety_signal_v3"] = saved_pipe
        model_registry.metadata["safety_signal_v3"].loaded = saved_meta_loaded


def test_synthetic_dataset_listing_and_predictions(client, auth_headers):
    trials_resp = client.get("/api/v1/ai/synthetic-trials", headers=auth_headers)
    assert trials_resp.status_code == 200
    trials_data = trials_resp.json()
    assert trials_data["total"] >= 1
    first_trial_id = trials_data["items"][0]["trial_id"]

    delay_resp = client.post(
        f"/api/v1/ai/synthetic-trials/{first_trial_id}/trial-delay/predict?include_explanation=true&top_n_explanations=3",
        headers=auth_headers,
    )
    assert delay_resp.status_code == 200
    assert delay_resp.json()["model_name"] == "trial_delay"
    assert len(delay_resp.json()["feature_contributions"]) == 3

    rec_resp = client.post(
        f"/api/v1/ai/synthetic-trials/{first_trial_id}/recruitment/predict?include_explanation=true&top_n_explanations=3",
        headers=auth_headers,
    )
    assert rec_resp.status_code == 200
    assert rec_resp.json()["model_name"] == "recruitment_shortfall"

    missing_trial = client.post(
        "/api/v1/ai/synthetic-trials/TRIAL_DOES_NOT_EXIST/trial-delay/predict",
        headers=auth_headers,
    )
    assert missing_trial.status_code == 404

    patients_resp = client.get("/api/v1/ai/synthetic-patients?limit=5", headers=auth_headers)
    assert patients_resp.status_code == 200
    patients_data = patients_resp.json()
    assert patients_data["returned"] == 5
    first_pid = patients_data["items"][0]["participant_id"]

    sae_resp = client.post(
        f"/api/v1/ai/synthetic-patients/{first_pid}/sae-risk/predict?model_name=safety_signal_v3&include_explanation=true&top_n_explanations=5",
        headers=auth_headers,
    )
    assert sae_resp.status_code == 200
    assert sae_resp.json()["model_name"] == "safety_signal_v3"
    assert len(sae_resp.json()["feature_contributions"]) == 5

    missing_pat = client.post(
        "/api/v1/ai/synthetic-patients/PATIENT_DOES_NOT_EXIST/sae-risk/predict",
        headers=auth_headers,
    )
    assert missing_pat.status_code == 404
