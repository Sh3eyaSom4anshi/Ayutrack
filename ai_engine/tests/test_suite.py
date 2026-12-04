"""AyuTrack / AIIA CTMS - Comprehensive Automated Test Suite.

Tests:
1. Synthetic dataset integrity & schema validation
2. Model persistence & pipeline integrity
3. Strict input validation and boundary enforcement
4. Prediction outputs, risk score calibration, and response standardization
5. Explainable AI (SHAP) feature attribution
6. Digital Twin live KPI calculation & What-If scenario simulation
7. Federated Learning simulation execution
"""

import pytest
import numpy as np
import pandas as pd
from pathlib import Path

from ai_engine.src.data_generation.validator import run_validation
from ai_engine.src.data_generation.validator_v3 import run_v3_validation
from ai_engine.src.prediction.loader import load_model_pipeline
from ai_engine.src.preprocessing.validator import (
    validate_and_prepare_features,
    InputValidationError
)
from ai_engine.src.risk_scoring.scorer import (
    probability_to_risk_score,
    score_to_risk_category,
    calculate_risk_profile
)
from ai_engine.src.prediction import (
    predict_trial_delay,
    predict_recruitment_shortfall,
    predict_safety_signal,
    predict_safety_signal_v3
)
from ai_engine.src.digital_twin.twin_engine import DigitalTwinEngine
from ai_engine.src.federated.simulation import FederatedSimulationServer
from ai_engine.api.main import app
from fastapi.testclient import TestClient
import openpyxl


class TestDataValidation:
    """Validate synthetic datasets."""

    def test_synthetic_data_integrity(self):
        is_valid, errors, _ = run_validation()
        assert is_valid, f"Data validation failed with errors: {errors}"
        assert len(errors) == 0


class TestModelPipelines:
    """Validate saved scikit-learn model pipelines."""

    @pytest.mark.parametrize("model_name", [
        "trial_delay",
        "recruitment_shortfall",
        "safety_signal"
    ])
    def test_pipeline_loading_and_interface(self, model_name):
        pipeline = load_model_pipeline(model_name)
        assert hasattr(pipeline, "predict")
        assert hasattr(pipeline, "predict_proba")
        assert hasattr(pipeline, "named_steps")


class TestInputValidation:
    """Validate strict feature presence and bounds."""

    def test_missing_features_raises_error(self):
        incomplete_data = {"recruitment_rate": 0.75}
        with pytest.raises(InputValidationError):
            validate_and_prepare_features(incomplete_data, "trial_delay")

    def test_out_of_bounds_feature_raises_error(self):
        invalid_data = {
            "recruitment_rate": 1.50,  # Invalid: > 1.0
            "number_of_sites": 4,
            "mean_site_activation_delay": 15.0,
            "protocol_deviations": 5,
            "visit_completion_rate": 0.85,
            "overdue_visits": 20
        }
        with pytest.raises(InputValidationError):
            validate_and_prepare_features(invalid_data, "trial_delay", strict_bounds=True)

    def test_valid_input_ordering(self):
        valid_data = {
            "overdue_visits": 10,
            "visit_completion_rate": 0.85,
            "protocol_deviations": 2,
            "mean_site_activation_delay": 12.0,
            "number_of_sites": 3,
            "recruitment_rate": 0.70
        }
        ordered_df, record_ids = validate_and_prepare_features(valid_data, "trial_delay")
        expected_cols = [
            "recruitment_rate", "number_of_sites", "mean_site_activation_delay",
            "protocol_deviations", "visit_completion_rate", "overdue_visits"
        ]
        assert list(ordered_df.columns) == expected_cols
        assert len(ordered_df) == 1


class TestRiskScoring:
    """Validate risk scoring and categorization consistency."""

    def test_probability_conversion(self):
        assert probability_to_risk_score(0.0) == 0.0
        assert probability_to_risk_score(0.4567) == 45.67
        assert probability_to_risk_score(1.0) == 100.0

    def test_risk_category_mapping(self):
        assert score_to_risk_category(25.0) == "Low"
        assert score_to_risk_category(40.0) == "Medium"
        assert score_to_risk_category(69.9) == "Medium"
        assert score_to_risk_category(70.0) == "High"
        assert score_to_risk_category(95.0) == "High"


class TestPredictionModules:
    """Validate standardized prediction outputs across all 3 models."""

    def test_trial_delay_prediction(self):
        sample = {
            "record_id": "TRIAL_TEST_01",
            "recruitment_rate": 0.75,
            "number_of_sites": 4,
            "mean_site_activation_delay": 14.0,
            "protocol_deviations": 5,
            "visit_completion_rate": 0.88,
            "overdue_visits": 20
        }
        res = predict_trial_delay(sample, include_explanation=True)
        assert res["record_id"] == "TRIAL_TEST_01"
        assert res["model_name"] == "trial_delay"
        assert res["predicted_class"] in [0, 1]
        assert 0.0 <= res["predicted_probability"] <= 1.0
        assert 0.0 <= res["risk_score"] <= 100.0
        assert res["risk_category"] in ["Low", "Medium", "High"]
        assert isinstance(res["explanation"], list)
        assert len(res["explanation"]) > 0

    def test_recruitment_shortfall_prediction(self):
        sample = {
            "record_id": "RECRUIT_TEST_01",
            "recruitment_rate": 0.40,
            "number_of_sites": 3,
            "mean_site_activation_delay": 35.0
        }
        res = predict_recruitment_shortfall(sample, include_explanation=True)
        assert res["record_id"] == "RECRUIT_TEST_01"
        assert res["model_name"] == "recruitment_shortfall"
        assert res["predicted_class"] in [0, 1]
        assert res["risk_category"] in ["Low", "Medium", "High"]

    def test_safety_signal_prediction(self):
        sample = {
            "record_id": "PATIENT_TEST_01",
            "age": 62,
            "medical_history_score": 4,
            "previous_adverse_events": 2,
            "previous_serious_events": 0,
            "visit_missed_count": 1,
            "days_since_last_visit": 30,
            "current_medication_risk": 1
        }
        res = predict_safety_signal(sample, include_explanation=True)
        assert res["record_id"] == "PATIENT_TEST_01"
        assert res["model_name"] == "safety_signal"
        assert res["predicted_class"] in [0, 1]
        assert res["risk_category"] in ["Low", "Medium", "High"]
        assert len(res["explanation"]) > 0


class TestDigitalTwin:
    """Validate Digital Twin live metrics and simulation."""

    def test_trial_digital_twin_generation(self):
        engine = DigitalTwinEngine()
        twin = engine.get_trial_twin("TRIAL_0001")
        assert twin["trial_id"] == "TRIAL_0001"
        assert 0.0 <= twin["summary_kpis"]["health_score"] <= 100.0
        assert len(twin["sites"]) > 0
        assert len(twin["historical_snapshots"]) == 6

    def test_what_if_simulation(self):
        engine = DigitalTwinEngine()
        sim = engine.simulate_what_if_scenario(
            trial_id="TRIAL_0001",
            recruitment_boost_pct=20.0,
            overdue_reduction_pct=50.0,
            add_tier1_sites=1
        )
        assert sim["trial_id"] == "TRIAL_0001"
        assert "baseline" in sim and "simulated" in sim
        assert sim["simulated"]["health_score"] >= sim["baseline"]["health_score"]


class TestClinicalV3AndLeakage:
    """Validate v3 clinical data, medicine/exposure/causality relationships, and zero leakage."""

    def test_v3_dataset_validation_passes(self):
        passed, report = run_v3_validation()
        assert passed, f"v3 validation failed: {report.get('errors')}"
        assert report["errors"] == []

    def test_v3_negative_dose_and_invalid_dates_caught(self):
        invalid_payload = {
            "age": 45,
            "medical_history_score": 2,
            "previous_adverse_events": 1,
            "previous_serious_events": 0,
            "visit_missed_count": 0,
            "days_since_last_visit": 10,
            "current_medication_risk": 0,
            "is_exposed_at_pred_date": 1,
            "actual_dose": -50.0,  # Invalid negative dose
            "exposure_duration_days": 30,
            "prior_dose_modification": 0,
            "prior_treatment_interruption": 0,
            "concomitant_medication_count": 0,
            "is_control_or_placebo": 0,
            "product_category": "Classical_Ayurvedic",
            "formulation_type": "Churna",
            "administration_route": "Oral",
            "frequency": "BID",
        }
        with pytest.raises(InputValidationError):
            validate_and_prepare_features(invalid_payload, "safety_signal_v3", strict_bounds=True)

    def test_v3_missing_optional_dose_and_unknown_route_allowed(self):
        partial_payload = {
            "record_id": "PARTIAL_EXP_01",
            "age": 55,
            "medical_history_score": 3,
            "previous_adverse_events": 1,
            "previous_serious_events": 0,
            "visit_missed_count": 1,
            "days_since_last_visit": 25,
            "current_medication_risk": 1,
            "is_exposed_at_pred_date": 1,
            "actual_dose": None,
            "exposure_duration_days": 45,
            "prior_dose_modification": 0,
            "prior_treatment_interruption": 0,
            "concomitant_medication_count": 1,
            "is_control_or_placebo": 0,
            "product_category": "Classical_Ayurvedic",
            "formulation_type": "Churna",
            "administration_route": "Unknown",
            "frequency": "BID",
        }
        res = predict_safety_signal_v3(partial_payload, include_explanation=True)
        assert res["model_name"] == "safety_signal_v3"
        assert res["predicted_class"] in [0, 1]
        assert res["risk_category"] in ["Low", "Medium", "High"]
        assert len(res["explanation"]) > 0

    def test_v3_temporal_leakage_free_split_and_features(self):
        pr_v3 = pd.read_csv("ai_engine/data/synthetic_v3/patient_risk_v3.csv", low_memory=False)
        exp = pd.read_csv("ai_engine/data/synthetic_v3/patient_treatment_exposure.csv", low_memory=False)

        # Ensure exposure_duration_days never exceeds (prediction_date - treatment_start_date)
        merged = pr_v3.merge(
            exp[["participant_id", "treatment_start_date", "interruption_date"]],
            on="participant_id", how="left"
        )
        exposed = merged[(merged["is_exposed_at_pred_date"] == 1) & merged["treatment_start_date"].notna()].copy()
        max_possible = (pd.to_datetime(exposed["prediction_date"]) - pd.to_datetime(exposed["treatment_start_date"])).dt.days
        assert (exposed["exposure_duration_days"] <= max_possible).all()

        # Ensure any participant with interruption_date > prediction_date has prior_treatment_interruption == 0
        future_int = merged[
            merged["interruption_date"].notna() &
            (pd.to_datetime(merged["interruption_date"]) > pd.to_datetime(merged["prediction_date"]))
        ]
        assert (future_int["prior_treatment_interruption"] == 0).all()

        # Ensure causal labels are NOT in model features
        v3_pipe = load_model_pipeline("safety_signal_v3")
        assert "causality_category" not in list(v3_pipe.feature_names_in_)
        assert "future_sae" not in list(v3_pipe.feature_names_in_)


class TestFastAPIEndpointsAndDeliverables:
    """Validate FastAPI REST endpoints and generated expert_validation Excel/doc deliverables."""

    def test_all_fastapi_endpoints(self):
        client = TestClient(app)
        assert client.get("/health").status_code == 200
        assert client.get("/api/v1/trials").status_code == 200
        assert client.get("/api/v1/trials/TRIAL_0001/digital-twin").status_code == 200
        assert client.post("/api/v1/digital-twin/what-if", json={"trial_id": "TRIAL_0001", "recruitment_boost_pct": 10.0}).status_code == 200
        assert client.get("/api/v1/products").status_code == 200
        assert client.get("/api/v1/trials/TRIAL_0001/treatment-arms").status_code == 200
        assert client.get("/api/v1/safety/deadlines").status_code == 200
        assert client.get("/api/v1/federated/results").status_code == 200

        pr_v3 = pd.read_csv("ai_engine/data/synthetic_v3/patient_risk_v3.csv", nrows=1).iloc[0]
        pid = pr_v3["participant_id"]
        assert client.get(f"/api/v1/participants/{pid}/clinical-profile").status_code == 200

        res_v3 = client.post("/api/v1/predict/safety-signal-v3", json={
            "record_id": pid,
            "age": int(pr_v3["age"]),
            "medical_history_score": int(pr_v3["medical_history_score"]),
            "previous_adverse_events": int(pr_v3["previous_adverse_events"]),
            "previous_serious_events": int(pr_v3["previous_serious_events"]),
            "visit_missed_count": int(pr_v3["visit_missed_count"]),
            "days_since_last_visit": int(pr_v3["days_since_last_visit"]),
            "current_medication_risk": int(pr_v3["current_medication_risk"]),
            "is_exposed_at_pred_date": int(pr_v3["is_exposed_at_pred_date"]),
            "actual_dose": None if pd.isna(pr_v3["actual_dose"]) else float(pr_v3["actual_dose"]),
            "exposure_duration_days": int(pr_v3["exposure_duration_days"]),
            "prior_dose_modification": int(pr_v3["prior_dose_modification"]),
            "prior_treatment_interruption": int(pr_v3["prior_treatment_interruption"]),
            "concomitant_medication_count": int(pr_v3["concomitant_medication_count"]),
            "is_control_or_placebo": int(pr_v3["is_control_or_placebo"]),
            "product_category": str(pr_v3["product_category"]),
            "formulation_type": None if pd.isna(pr_v3["formulation_type"]) else str(pr_v3["formulation_type"]),
            "administration_route": None if pd.isna(pr_v3["administration_route"]) else str(pr_v3["administration_route"]),
            "frequency": None if pd.isna(pr_v3["frequency"]) else str(pr_v3["frequency"]),
            "include_explanation": True,
        })
        assert res_v3.status_code == 200
        assert res_v3.json()["model_name"] == "safety_signal_v3"

    def test_sample_workbook_linkage_and_required_deliverables(self):
        sample_wb = Path("expert_validation/SAMPLE_CLINICAL_RECORDS.xlsx")
        assert sample_wb.exists()
        wb = openpyxl.load_workbook(sample_wb, read_only=True)
        expected_sheets = [
            "Trials", "Research Sites", "Participants", "Investigational Products",
            "Formulations and Ingredients", "Treatment Arms", "Patient Treatment Exposure",
            "Concomitant Medication", "Visits", "Adverse Events", "Causality Assessments",
            "Patient Risk Predictions"
        ]
        assert wb.sheetnames == expected_sheets
        wb.close()

        # Verify participant IDs link cleanly across sheets
        parts_df = pd.read_excel(sample_wb, sheet_name="Participants", skiprows=1)
        exp_df = pd.read_excel(sample_wb, sheet_name="Patient Treatment Exposure", skiprows=1)
        pred_df = pd.read_excel(sample_wb, sheet_name="Patient Risk Predictions", skiprows=1)
        ae_df = pd.read_excel(sample_wb, sheet_name="Adverse Events", skiprows=1)
        caus_df = pd.read_excel(sample_wb, sheet_name="Causality Assessments", skiprows=1)

        part_ids = set(parts_df["participant_id"])
        assert len(part_ids) == 25
        assert set(exp_df["participant_id"]).issubset(part_ids)
        assert set(pred_df["participant_id"]) == part_ids
        assert set(caus_df["adverse_event_id"]).issubset(set(ae_df["adverse_event_id"]))

        # Verify all expected expert_validation deliverables exist and are non-empty
        required_files = [
            "README_FOR_EXPERTS.md",
            "PROJECT_OVERVIEW_V3.md",
            "IMPLEMENTATION_BASELINE_AUDIT.md",
            "CLINICAL_DATA_MODEL.md",
            "MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx",
            "ADVERSE_EVENT_DATA_DICTIONARY.xlsx",
            "PATIENT_RISK_FEATURE_DICTIONARY.xlsx",
            "SYNTHETIC_DATA_METHODOLOGY.md",
            "SYNTHETIC_DATA_VALIDATION_REPORT.md",
            "SAMPLE_CLINICAL_RECORDS.xlsx",
            "MEDICINE_EXPOSURE_CASE_STUDIES.xlsx",
            "ADVERSE_EVENT_CASE_STUDIES.xlsx",
            "SAE_RISK_PREDICTION_EXAMPLES.xlsx",
            "DATA_QUALITY_ISSUES.xlsx",
            "EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx",
            "EXPERT_FEEDBACK_FORM.docx",
            "CLINICAL_WORKFLOW_DIAGRAM.md",
            "PATIENT_SAFETY_PREDICTION_WORKFLOW.md",
            "MODEL_EVALUATION_REPORT_V3.md",
            "SHAP_EXPLAINABILITY_REPORT.md",
            "DIGITAL_TWIN_DEMONSTRATION.md",
            "API_ENDPOINT_REFERENCE.md",
            "LIMITATIONS_AND_NON_CLAIMS.md",
            "EXPERT_MEETING_PRESENTATION.md",
            "FINAL_EXPERT_VALIDATION_SUMMARY.md",
        ]
        for fname in required_files:
            fpath = Path("expert_validation") / fname
            assert fpath.exists(), f"Missing deliverable: {fpath}"
            assert fpath.stat().st_size > 0, f"Empty deliverable: {fpath}"


class TestAuditFixesRegression:
    """Regression tests for bugs discovered during the AI/ML module audit."""

    def test_participant_id_not_shadowed_by_trial_id(self):
        pr_row = pd.read_csv("ai_engine/data/synthetic_v3/patient_risk_v3.csv", nrows=1).iloc[0].to_dict()
        res_v3 = predict_safety_signal_v3(pr_row, include_explanation=False)
        assert res_v3["record_id"] == pr_row["participant_id"]

        pr_v1 = pd.read_csv("ai_engine/data/synthetic/patient_risk.csv", nrows=1).iloc[0].to_dict()
        res_v1 = predict_safety_signal(pr_v1, include_explanation=False)
        assert res_v1["record_id"] == pr_v1["participant_id"]

    def test_digital_twin_noop_what_if_preserves_baseline_health(self):
        engine = DigitalTwinEngine()
        sim = engine.simulate_what_if_scenario(
            trial_id="TRIAL_0001",
            recruitment_boost_pct=0.0,
            overdue_reduction_pct=0.0,
            add_tier1_sites=0,
        )
        assert sim["simulated"]["health_score"] == sim["baseline"]["health_score"]
        assert sim["simulated"]["health_score_delta"] == 0.0

    def test_federated_simulation_nonzero_recall_and_f1(self):
        server = FederatedSimulationServer(num_rounds=5)
        res = server.run_simulation()
        comp = res["baseline_comparison"]
        assert comp["federated_global_recall"] > 0.0
        assert comp["federated_global_f1"] > 0.0
        assert comp["centralized_pooled_recall"] > 0.0

    def test_health_endpoint_version_matches_app(self):
        client = TestClient(app)
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json()["version"] == "3.0.0"
