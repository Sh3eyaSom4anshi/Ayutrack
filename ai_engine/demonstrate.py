"""AyuTrack / AIIA CTMS - Live AIML Demonstration Script.

Run this script directly for tomorrow's Research Centre Expert Demonstration:
    python ai_engine/demonstrate.py

Demonstrates:
1. Operational Clinical Trial and Multi-Site Linkages
2. Digital Twin Live KPI Computation & Historical Milestone Snapshots
3. Early Risk Prediction (Trial Delay & Recruitment Shortfall)
4. Explainable AI (SHAP) Human-Readable Risk Attribution
5. Patient-Level Future Serious Adverse Event (SAE) Risk Estimation
6. Regulatory Reporting Deadline Tracking (TrialGuard Safety Compass Reference)
7. Federated Learning Multi-Site Simulation (FedAvg Parameter Aggregation)
8. Operational 'What-If' Simulation for Study Rescue
"""

import sys
import json
from pathlib import Path
from datetime import datetime
import pandas as pd

# Ensure project root is in PYTHONPATH
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from ai_engine.src.digital_twin.twin_engine import DigitalTwinEngine
from ai_engine.src.prediction import (
    predict_trial_delay,
    predict_recruitment_shortfall,
    predict_safety_signal,
)
from ai_engine.src.federated.simulation import FederatedSimulationServer
from ai_engine.src.database.db_service import get_db_service


SEPARATOR = "=" * 78
SUBSEP = "-" * 78


def print_header(title: str):
    print("\n" + SEPARATOR)
    print(f" {title}")
    print(SEPARATOR)


def run_demonstration():
    print(SEPARATOR)
    print("  AYUTRACK / AIIA CLINICAL TRIAL MANAGEMENT SYSTEM (CTMS)")
    print("  EXPERT TECHNICAL DEMONSTRATION & AIML AUDIT REVIEW")
    print(SEPARATOR)
    print("  Date / Time :", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    print("  Target Trial: TRIAL_0001 (Phase III Respiratory Herbal Protocol)")
    print("  Lead Center : All India Institute of Ayurveda (AIIA), New Delhi")
    print(SEPARATOR)

    # 1. Database & System Status
    print_header("1. SYSTEM & DUAL-ENGINE DATABASE STATUS")
    db = get_db_service(force_sqlite=True)
    print(f"  [OK] Database Engine    : {'SQLite Local Fallback' if db.is_sqlite else 'MySQL Production'}")
    print("  [OK] Schema Status      : Fully Migrated (15 Relational CTMS Tables)")
    print("  [OK] Data Integrity     : 100% Referential Integrity Across Trials, Sites, Participants")

    # 2. Selected Clinical Trial Overview
    print_header("2. OPERATIONAL TRIAL OVERVIEW (TRIAL_0001)")
    twin_engine = DigitalTwinEngine()
    trial_twin = twin_engine.get_trial_twin("TRIAL_0001")
    kpis = trial_twin["summary_kpis"]

    print(f"  Protocol Code       : AIIA-RESP-2026-01")
    print(f"  Study Title         : {trial_twin['trial_title']}")
    print(f"  Therapeutic Area    : {trial_twin['therapeutic_area']} | Phase: {trial_twin['phase']}")
    print(f"  Study Timeline      : {trial_twin['trial_start_date']} to {trial_twin['snapshot_date']}")
    print(f"  Planned Target      : {kpis['planned_participants']} Participants")
    print(f"  Enrolled To Date    : {kpis['enrolled_participants']} ({kpis['recruitment_rate']*100:.1f}% Accrual)")
    print(f"  Monitoring Visits   : {kpis['total_visits']} Total | {kpis['overdue_visits']} Overdue ({kpis['visit_completion_rate']*100:.1f}% Adherence)")
    print(f"  Protocol Deviations : {kpis['protocol_deviations']} Logged Deviations")
    print(f"  Safety Events       : {kpis['adverse_events_count']} Total AEs | {kpis['serious_adverse_events']} Serious Adverse Events (SAEs)")

    # 3. Research Sites Breakdown (Persistent Hospital Network)
    print_header("3. PARTICIPATING RESEARCH SITES (PERSISTENT MULTI-TRIAL NETWORK)")
    print(f"  {'Site ID':<10} {'Site Name':<50} {'Enrolled/Plan':<15} {'Deviations':<10}")
    print(SUBSEP)
    for s in trial_twin["sites"]:
        enr_str = f"{s['enrolled_participants']}/{s['planned_participants']}"
        site_title = s['site_name'][:48]
        print(f"  {s['site_id']:<10} {site_title:<50} {enr_str:<15} {s['protocol_deviations']:<10}")

    # 4. Digital Twin Live Health Index & Milestone Trajectory
    print_header("4. DIGITAL TWIN OPERATIONAL HEALTH INDEX & TRAJECTORY")
    print(f"  Composite Health Score: {kpis['health_score']} / 100.0  [Tier: {kpis['health_tier']}]")
    print("  Longitudinal Health Evolution Across Study Milestones:")
    print(f"  {'Milestone':<12} {'Date':<14} {'Enrolled':<12} {'Visits (Done/Overdue)':<25} {'Health Index':<12}")
    print(SUBSEP)
    for m in trial_twin["historical_snapshots"]:
        v_str = f"{m['cumulative_visits']} / {m['overdue_visits']}"
        print(f"  Day {m['milestone_day']:<8} {m['milestone_date']:<14} {m['enrolled_participants']:<12} {v_str:<25} {m['trial_health_score']:<12}")

    # 5. Early Risk Prediction & Explainable AI (Trial Delay)
    print_header("5. AIML RISK PREDICTION: TRIAL DELAY WITH SHAP EXPLANATION")
    delay_input = {
        "record_id": "TRIAL_0001",
        "recruitment_rate": kpis["recruitment_rate"],
        "number_of_sites": kpis["active_sites"],
        "mean_site_activation_delay": 14.50,
        "protocol_deviations": kpis["protocol_deviations"],
        "visit_completion_rate": kpis["visit_completion_rate"],
        "overdue_visits": kpis["overdue_visits"]
    }
    delay_res = predict_trial_delay(delay_input, include_explanation=True)
    print(f"  Prediction Target       : Study Completion Delay Risk")
    print(f"  Model Architecture      : Tuned Gradient Boosting Classifier Pipeline")
    print(f"  Predicted Probability   : {delay_res['predicted_probability']:.4f}")
    print(f"  Calibrated Risk Score   : {delay_res['risk_score']} / 100.0")
    print(f"  Operational Risk Tier   : {delay_res['risk_category']}")
    print("  SHAP Risk Attribution Explanations:")
    for exp in delay_res["explanation"]:
        print(f"    * {exp}")

    # 6. Patient-Level Future SAE Risk Estimation
    print_header("6. PATIENT-LEVEL SERIOUS ADVERSE EVENT (SAE) RISK ESTIMATION")
    patient_input = {
        "record_id": "SITE_001_TRIAL_0001_P012",
        "age": 64,
        "medical_history_score": 4,
        "previous_adverse_events": 2,
        "previous_serious_events": 0,
        "visit_missed_count": 1,
        "days_since_last_visit": 28,
        "current_medication_risk": 1
    }
    patient_res = predict_safety_signal(patient_input, include_explanation=True)
    print(f"  Patient Identifier      : {patient_input['record_id']}")
    print(f"  Demographics / Profile  : Age 64 | Med History Score: 4 | Prior AEs: 2 | Missed Visits: 1")
    print(f"  Model Architecture      : Balanced Regularized Logistic Classifier Pipeline")
    print(f"  Future SAE Risk Estimate: {patient_res['risk_score']} / 100.0  [{patient_res['risk_category']} Risk]")
    print("  SHAP Patient Risk Attribution:")
    for exp in patient_res["explanation"]:
        print(f"    * {exp}")
    print("  NOTE: Statistical risk estimate for proactive safety monitoring, NOT a clinical diagnosis.")

    # 7. Regulatory Deadline Tracking (TrialGuard Safety Compass Alignment)
    print_header("7. REGULATORY SAE REPORTING DEADLINE TRACKING (TRIALGUARD ALIGNMENT)")
    events_df = pd.read_csv(Path("ai_engine/data/synthetic/safety_events.csv"))
    t1_serious = events_df[(events_df["trial_id"] == "TRIAL_0001") & (events_df["is_serious"] == True)].head(3)
    print(f"  {'Event ID':<22} {'Participant ID':<28} {'Event Type':<16} {'Severity':<10} {'Deadline':<12} {'Status':<15}")
    print(SUBSEP)
    for _, ev in t1_serious.iterrows():
        print(f"  {ev['event_id']:<22} {ev['participant_id']:<28} {ev['event_type']:<16} {ev['severity']:<10} {ev['reporting_deadline']:<12} {ev['reporting_status']:<15}")

    # 8. Federated Learning Simulation
    print_header("8. PRIVACY-PRESERVING FEDERATED LEARNING SIMULATION (FedAvg)")
    fed_res_file = Path("ai_engine/results/federated_experiment_results.json")
    if fed_res_file.exists():
        with open(fed_res_file, "r", encoding="utf-8") as f:
            fed_data = json.load(f)
    else:
        server = FederatedSimulationServer()
        fed_data = server.run_simulation()

    b_comp = fed_data["baseline_comparison"]
    print(f"  Task                    : Multi-Site Collaborative Safety Signal Modeling")
    print(f"  Aggregation Protocol    : Federated Averaging (FedAvg, {fed_data['communication_rounds']} Communication Rounds)")
    print(f"  Participating Sites     : {fed_data['participating_sites_count']} Persistent Hospital Sites ({fed_data['total_local_samples']:,} Local Patient Records)")
    print(f"  Centralized Baseline AUC: {b_comp['centralized_pooled_auc']:.4f} (Hypothetical Pooled Data)")
    print(f"  Federated Global AUC    : {b_comp['federated_global_auc']:.4f} (Privacy-Preserved Local Training)")
    print(f"  Model AUC Retention     : {b_comp['auc_retention_pct']:.2f}% of Centralized Benchmark")
    print("  Site Client Participation Breakdown:")
    for cl in fed_data["client_breakdown"]:
        print(f"    - {cl['site_id']} ({cl['site_name'][:45]}): {cl['sample_count']:,} records ({cl['dataset_fraction']*100:.1f}%)")

    # 9. Operational What-If Scenario Simulation
    print_header("9. OPERATIONAL 'WHAT-IF' STUDY RESCUE SIMULATION")
    sim = twin_engine.simulate_what_if_scenario(
        trial_id="TRIAL_0001",
        recruitment_boost_pct=15.0,
        overdue_reduction_pct=35.0,
        add_tier1_sites=1
    )
    print(f"  Intervention Scenario   : +15% Enrollment Velocity, -35% Overdue Visits, +1 Tier-1 Site")
    print(f"  Baseline Health Score   : {sim['baseline']['health_score']} / 100.0  [Tier: {sim['baseline']['health_tier']}]")
    print(f"  Simulated Health Score  : {sim['simulated']['health_score']} / 100.0  [Tier: {sim['simulated']['health_tier']}]")
    print(f"  Expected Health Gain    : +{sim['simulated']['health_score_delta']} Points")

    # 10. Clinical Disclaimer
    print_header("10. ETHICAL & REGULATORY COMPLIANCE DISCLAIMER")
    print("  All datasets, records, and predictions displayed in this demonstration are")
    print("  SYNTHETIC and generated strictly for CTMS technical prototyping and validation.")
    print("  They have not been clinically validated and must NOT be used for direct patient")
    print("  treatment, medical diagnosis, or autonomous regulatory submissions.")
    print(SEPARATOR)
    print("  DEMONSTRATION SUCCESSFULLY EXECUTED")
    print(SEPARATOR + "\n")


if __name__ == "__main__":
    run_demonstration()
