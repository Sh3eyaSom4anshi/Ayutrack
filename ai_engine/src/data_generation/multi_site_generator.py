"""AyuTrack / AIIA CTMS - Multi-Site Synthetic Clinical Trial Data Generator.

Generates realistic, interconnected synthetic datasets for:
1. Persistent Research Sites (persistent fictional hospital/academic institutes)
2. Clinical Trials (multi-phase clinical studies)
3. Trial-Site Links (many-to-many relationship supporting multi-trial sites)
4. Participants (demographics and baseline clinical risk factors)
5. Monitoring Visits (longitudinal adherence and overdue visit tracking)
6. Adverse Events (with severity, SAE classification, and regulatory reporting deadlines)
7. Patient Risk Dataset (temporally strict future SAE outcome window)
8. Provenance and Generation Metadata

All data is strictly fictional and generated for CTMS prototyping and AI/ML demonstration.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Dict, List, Any
import numpy as np
import pandas as pd


RANDOM_SEED = 42
GENERATOR_VERSION = "2.1.0"
DATA_SOURCE = "AyuTrack CTMS Synthetic Engine"

# Base configuration
NUMBER_OF_TRIALS = 300
START_DATE = pd.Timestamp("2026-01-01")

PROJECT_ROOT = Path(__file__).resolve().parents[2]
OUTPUT_DIR = PROJECT_ROOT / "data" / "synthetic"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


# Fictional persistent research sites (modeled on prominent Indian clinical research hospitals)
PERSISTENT_SITES = [
    {"site_id": "SITE_001", "site_name": "All India Institute of Ayurveda (AIIA), New Delhi", "tier": "Tier-1", "quality": 0.92, "active_investigators": 8},
    {"site_id": "SITE_002", "site_name": "AIIMS Department of Clinical Research, New Delhi", "tier": "Tier-1", "quality": 0.90, "active_investigators": 9},
    {"site_id": "SITE_003", "site_name": "KEM Hospital Research Centre, Mumbai", "tier": "Tier-1", "quality": 0.88, "active_investigators": 7},
    {"site_id": "SITE_004", "site_name": "Tata Memorial Centre Clinical Trials Unit, Mumbai", "tier": "Tier-1", "quality": 0.91, "active_investigators": 8},
    {"site_id": "SITE_005", "site_name": "Post Graduate Institute of Medical Education & Research (PGIMER), Chandigarh", "tier": "Tier-1", "quality": 0.89, "active_investigators": 7},
    {"site_id": "SITE_006", "site_name": "NIMHANS Clinical Research Facility, Bengaluru", "tier": "Tier-1", "quality": 0.87, "active_investigators": 6},
    {"site_id": "SITE_007", "site_name": "National Institute of Ayurveda (NIA), Jaipur", "tier": "Tier-2", "quality": 0.82, "active_investigators": 5},
    {"site_id": "SITE_008", "site_name": "King George's Medical University Clinical Trials Wing, Lucknow", "tier": "Tier-2", "quality": 0.79, "active_investigators": 5},
    {"site_id": "SITE_009", "site_name": "Madras Medical College Clinical Research Unit, Chennai", "tier": "Tier-2", "quality": 0.80, "active_investigators": 6},
    {"site_id": "SITE_010", "site_name": "Sree Chitra Tirunal Institute for Medical Sciences, Thiruvananthapuram", "tier": "Tier-2", "quality": 0.84, "active_investigators": 5},
    {"site_id": "SITE_011", "site_name": "Institute of Post-Graduate Ayurvedic Education & Research, Kolkata", "tier": "Tier-2", "quality": 0.76, "active_investigators": 4},
    {"site_id": "SITE_012", "site_name": "Government Ayurveda Medical College & Hospital, Mysuru", "tier": "Tier-3", "quality": 0.73, "active_investigators": 4},
    {"site_id": "SITE_013", "site_name": "Banaras Hindu University Faculty of Ayurveda Research Centre, Varanasi", "tier": "Tier-2", "quality": 0.81, "active_investigators": 5},
    {"site_id": "SITE_014", "site_name": "Gujarat Ayurved University Clinical Hospital, Jamnagar", "tier": "Tier-2", "quality": 0.78, "active_investigators": 4},
    {"site_id": "SITE_015", "site_name": "Osmania General Hospital Clinical Research Centre, Hyderabad", "tier": "Tier-3", "quality": 0.72, "active_investigators": 4},
]

TRIAL_THERAPEUTIC_AREAS = [
    ("Metabolic Disorders", "Botanical Formulation in Type 2 Diabetes Management", "Phase II"),
    ("Respiratory Health", "Standardized Herbal Extract for Chronic Bronchitis", "Phase III"),
    ("Integrative Oncology", "Ayurvedic Adjuvant Protocol in Chemotherapy-Induced Fatigue", "Phase II"),
    ("Musculoskeletal", "Polyherbal Formulation in Knee Osteoarthritis Relief", "Phase III"),
    ("Immunology", "Classical Rasayana Formulation in Post-Viral Convalescence", "Phase II"),
    ("Gastroenterology", "Ayurvedic Regimen in Functional Dyspepsia and IBS", "Phase III"),
    ("Cardiovascular Health", "Herbomineral Lipid Management Formulation", "Phase II"),
    ("Neuropsychiatry", "Standardized Medhya Rasayana in Mild Cognitive Impairment", "Phase II"),
]


def standardize(series: pd.Series) -> pd.Series:
    """Standardize numerical series with 0-std fallback."""
    std = series.std(ddof=0)
    return (series - series.mean()) / std if std != 0 else series * 0


def generate_binary_labels(risk_scores: pd.Series, positive_rate: float) -> pd.Series:
    """Assign binary positive labels to top percentile of risk scores."""
    num_positive = round(len(risk_scores) * positive_rate)
    ranks = risk_scores.rank(method="first", ascending=False)
    return (ranks <= num_positive).astype(int)


def generate_all_datasets(seed: int = RANDOM_SEED) -> Dict[str, pd.DataFrame]:
    """Execute end-to-end multi-site synthetic clinical trial data generation."""
    rng = np.random.default_rng(seed)
    gen_time_iso = datetime.now(timezone.utc).isoformat()

    print(f"Starting Multi-Site Synthetic Data Generation (v{GENERATOR_VERSION}, seed={seed})...")

    # Storage collections
    trials_records: List[Dict[str, Any]] = []
    trial_sites_records: List[Dict[str, Any]] = []
    participants_records: List[Dict[str, Any]] = []
    visits_records: List[Dict[str, Any]] = []
    safety_events_records: List[Dict[str, Any]] = []

    site_pool = PERSISTENT_SITES.copy()
    site_ids = [s["site_id"] for s in site_pool]
    site_dict = {s["site_id"]: s for s in site_pool}

    # Generate 300 Trials
    for t_idx in range(1, NUMBER_OF_TRIALS + 1):
        trial_id = f"TRIAL_{t_idx:04d}"
        t_meta = TRIAL_THERAPEUTIC_AREAS[t_idx % len(TRIAL_THERAPEUTIC_AREAS)]
        therapeutic_area, trial_title, phase = t_meta

        trial_start = START_DATE + pd.Timedelta(days=int(rng.integers(0, 180)))
        snapshot_date = trial_start + pd.Timedelta(days=180)
        prediction_date = snapshot_date - pd.Timedelta(days=30)

        # Select 3 to 6 distinct persistent research sites for this trial
        num_assigned_sites = int(rng.integers(3, 7))
        chosen_site_ids = rng.choice(site_ids, size=num_assigned_sites, replace=False).tolist()

        trial_site_links = []

        for site_id in chosen_site_ids:
            site_meta = site_dict[site_id]
            planned_count = int(rng.integers(30, 65))

            # Site quality with trial-specific variation
            site_quality = float(np.clip(
                site_meta["quality"] + rng.normal(0, 0.05),
                0.45, 0.98
            ))

            activation_delay = int(rng.integers(0, 46))
            enrollment_prob = float(np.clip(
                site_quality - activation_delay * 0.003,
                0.15, 0.95
            ))
            protocol_deviations = int(rng.poisson(1.0 + (1 - site_quality) * 5))

            ts_id = f"TS_{trial_id}_{site_id}"
            trial_site_record = {
                "trial_site_id": ts_id,
                "trial_id": trial_id,
                "site_id": site_id,
                "site_name": site_meta["site_name"],
                "hospital_name": site_meta["site_name"],
                "planned_participants": planned_count,
                "site_quality": round(site_quality, 3),
                "activation_delay_days": activation_delay,
                "protocol_deviations": protocol_deviations,
                "enrolled_participants": 0,
                "is_synthetic": True
            }
            trial_sites_records.append(trial_site_record)
            trial_site_links.append(trial_site_record)

            # Generate Participants for this trial-site combination
            enrolled_in_site = 0
            for p_idx in range(1, planned_count + 1):
                participant_id = f"{site_id}_{trial_id}_P{p_idx:03d}"
                is_enrolled = (rng.random() < enrollment_prob)

                if not is_enrolled:
                    status = "screen_failed"
                    enrollment_date = None
                else:
                    enrolled_in_site += 1
                    enroll_day = int(rng.integers(0, 181))
                    enrollment_date = trial_start + pd.Timedelta(days=enroll_day)

                    # Participant completion status
                    rand_status = rng.random()
                    if rand_status < 0.10:
                        status = "withdrawn"
                    elif rand_status < 0.25:
                        status = "completed"
                    else:
                        status = "enrolled"

                # Baseline clinical features
                age = int(rng.integers(18, 76))
                med_hist_score = int(rng.integers(0, 6))
                medication_risk = int(rng.choice([0, 1], p=[0.65, 0.35]))

                participants_records.append({
                    "participant_id": participant_id,
                    "trial_id": trial_id,
                    "site_id": site_id,
                    "enrollment_date": enrollment_date.date() if enrollment_date is not None else None,
                    "participant_status": status,
                    "age": age,
                    "medical_history_score": med_hist_score,
                    "current_medication_risk": medication_risk,
                    "is_synthetic": True,
                    "data_source": DATA_SOURCE
                })

                if not is_enrolled or enrollment_date is None:
                    continue

                # Generate Monitoring Visits (Scheduled at 30, 60, 90, 120 days post-enrollment)
                visit_completion_prob = float(np.clip(
                    0.92 - (1 - site_quality) * 0.35,
                    0.40, 0.98
                ))

                for v_num, v_offset in enumerate([30, 60, 90, 120], start=1):
                    planned_vdate = enrollment_date + pd.Timedelta(days=v_offset)
                    if planned_vdate > snapshot_date:
                        continue

                    completed = (rng.random() < visit_completion_prob)
                    if completed:
                        v_status = "completed"
                        max_delay = min(7, (snapshot_date - planned_vdate).days)
                        actual_vdate = planned_vdate + pd.Timedelta(days=int(rng.integers(0, max_delay + 1)))
                    else:
                        v_status = "overdue"
                        actual_vdate = None

                    visits_records.append({
                        "visit_id": f"{participant_id}_V{v_num}",
                        "trial_id": trial_id,
                        "site_id": site_id,
                        "participant_id": participant_id,
                        "visit_number": v_num,
                        "planned_visit_date": planned_vdate.date(),
                        "actual_visit_date": actual_vdate.date() if actual_vdate is not None else None,
                        "visit_status": v_status,
                        "is_synthetic": True
                    })

                # Generate Adverse Events
                num_events = int(rng.poisson(0.80))
                event_types = ["Nausea", "Headache", "Dizziness", "Fatigue", "Digestive_Disorder", "Skin_Reaction", "Joint_Stiffness"]

                for e_num in range(num_events):
                    e_days = max((snapshot_date - enrollment_date).days, 0)
                    e_date = enrollment_date + pd.Timedelta(days=int(rng.integers(0, e_days + 1)))

                    severity = rng.choice(["Mild", "Moderate", "Severe"], p=[0.65, 0.28, 0.07])
                    sae_prob = float(np.clip(
                        0.04 + (age - 18) / 57 * 0.07 + med_hist_score * 0.012 + medication_risk * 0.06,
                        0.04, 0.30
                    ))
                    is_serious = bool(rng.random() < sae_prob or severity == "Severe")

                    # Regulatory Deadline Tracking (Aligned with TrialGuard Safety Compass workflow)
                    # Serious = 7 days for life threatening/severe, 15 days for general SAE
                    reporting_days = 7 if (is_serious and severity == "Severe") else (15 if is_serious else 30)
                    reporting_deadline = e_date + pd.Timedelta(days=reporting_days)

                    # Reporting status as of snapshot
                    if snapshot_date >= reporting_deadline:
                        rep_status = "Reported On Time" if rng.random() > 0.08 else "Overdue Reporting"
                    else:
                        rep_status = "Pending Review"

                    safety_events_records.append({
                        "event_id": f"{participant_id}_AE{e_num + 1}",
                        "trial_id": trial_id,
                        "site_id": site_id,
                        "participant_id": participant_id,
                        "event_date": e_date.date(),
                        "event_type": str(rng.choice(event_types)),
                        "severity": severity,
                        "is_serious": is_serious,
                        "reporting_deadline": reporting_deadline.date(),
                        "reporting_status": rep_status,
                        "is_synthetic": True
                    })

            trial_site_record["enrolled_participants"] = enrolled_in_site

        # Calculate Trial-Level Aggregates
        trial_participants = [p for p in participants_records if p["trial_id"] == trial_id]
        trial_visits = [v for v in visits_records if v["trial_id"] == trial_id]
        trial_events = [e for e in safety_events_records if e["trial_id"] == trial_id]

        planned_total = sum(s["planned_participants"] for s in trial_site_links)
        enrolled_total = sum(s["enrolled_participants"] for s in trial_site_links)
        recruitment_rate = enrolled_total / planned_total if planned_total > 0 else 0.0

        completed_v = sum(1 for v in trial_visits if v["visit_status"] == "completed")
        overdue_v = sum(1 for v in trial_visits if v["visit_status"] == "overdue")
        total_v = len(trial_visits)
        v_completion_rate = completed_v / total_v if total_v > 0 else 0.0

        tot_deviations = sum(s["protocol_deviations"] for s in trial_site_links)
        mean_delay = float(np.mean([s["activation_delay_days"] for s in trial_site_links]))

        trials_records.append({
            "trial_id": trial_id,
            "trial_title": trial_title,
            "phase": phase,
            "therapeutic_area": therapeutic_area,
            "trial_start_date": trial_start.date(),
            "snapshot_date": snapshot_date.date(),
            "planned_participants": planned_total,
            "enrolled_participants": enrolled_total,
            "recruitment_rate": round(recruitment_rate, 4),
            "number_of_sites": num_assigned_sites,
            "mean_site_activation_delay": round(mean_delay, 2),
            "protocol_deviations": tot_deviations,
            "total_visits": total_v,
            "completed_visits": completed_v,
            "overdue_visits": overdue_v,
            "visit_completion_rate": round(v_completion_rate, 4),
            "adverse_events": len(trial_events),
            "is_synthetic": True,
            "data_source": DATA_SOURCE
        })

    # Convert to DataFrames
    trials_df = pd.DataFrame(trials_records)
    trial_sites_df = pd.DataFrame(trial_sites_records)
    sites_df = pd.DataFrame(PERSISTENT_SITES)
    participants_df = pd.DataFrame(participants_records)
    visits_df = pd.DataFrame(visits_records)
    safety_events_df = pd.DataFrame(safety_events_records)

    # Generate Balanced Target Labels
    DELAY_RATE = 0.40
    RECRUITMENT_SHORTFALL_RATE = 0.35

    delay_score = (
        0.30 * standardize(1 - trials_df["recruitment_rate"])
        + 0.15 * standardize(trials_df["mean_site_activation_delay"])
        + 0.25 * standardize(trials_df["overdue_visits"])
        + 0.15 * standardize(trials_df["protocol_deviations"])
        + 0.15 * standardize(1 - trials_df["visit_completion_rate"])
        + rng.normal(0, 0.20, len(trials_df))
    )

    recruitment_score = (
        0.75 * standardize(1 - trials_df["recruitment_rate"])
        + 0.25 * standardize(trials_df["mean_site_activation_delay"])
        + rng.normal(0, 0.20, len(trials_df))
    )

    trials_df["trial_delay"] = generate_binary_labels(delay_score, DELAY_RATE)
    trials_df["recruitment_shortfall"] = generate_binary_labels(recruitment_score, RECRUITMENT_SHORTFALL_RATE)

    # Build Patient-Level SAE Risk Dataset with Strict Temporal Separation
    print("Building temporally-valid patient-level SAE risk dataset...")
    trial_snapshots = trials_df.set_index("trial_id")["snapshot_date"].to_dict()
    events_by_p = {pid: grp for pid, grp in safety_events_df.groupby("participant_id")}
    visits_by_p = {pid: grp for pid, grp in visits_df.groupby("participant_id")}

    patient_risk_rows: List[Dict[str, Any]] = []

    for p in participants_records:
        if p["enrollment_date"] is None:
            continue

        pid = p["participant_id"]
        tid = p["trial_id"]
        enroll_date = pd.Timestamp(p["enrollment_date"])
        snap_date = pd.Timestamp(trial_snapshots[tid])
        pred_date = snap_date - pd.Timedelta(days=30)

        # Participant must be enrolled on or before prediction date
        if enroll_date > pred_date:
            continue

        p_events = events_by_p.get(pid, safety_events_df.iloc[0:0])
        p_visits = visits_by_p.get(pid, visits_df.iloc[0:0])

        p_events_dt = p_events.copy()
        if not p_events_dt.empty:
            p_events_dt["event_date"] = pd.to_datetime(p_events_dt["event_date"])

        p_visits_dt = p_visits.copy()
        if not p_visits_dt.empty:
            p_visits_dt["planned_visit_date"] = pd.to_datetime(p_visits_dt["planned_visit_date"])
            p_visits_dt["actual_visit_date"] = pd.to_datetime(p_visits_dt["actual_visit_date"])

        # Historical events strictly on or before prediction date
        hist_events = p_events_dt[p_events_dt["event_date"] <= pred_date] if not p_events_dt.empty else p_events_dt
        # Future events strictly in the 30-day outcome window: (pred_date, snap_date]
        fut_events = p_events_dt[(p_events_dt["event_date"] > pred_date) & (p_events_dt["event_date"] <= snap_date)] if not p_events_dt.empty else p_events_dt

        hist_visits = p_visits_dt[p_visits_dt["planned_visit_date"] <= pred_date] if not p_visits_dt.empty else p_visits_dt
        comp_visits = hist_visits[(hist_visits["visit_status"] == "completed") & hist_visits["actual_visit_date"].notna()] if not hist_visits.empty else hist_visits

        if not comp_visits.empty:
            last_v = comp_visits["actual_visit_date"].max()
            days_since_v = (pred_date - last_v).days
        else:
            days_since_v = (pred_date - enroll_date).days

        future_sae = int(((fut_events["is_serious"] == True)).any()) if not fut_events.empty else 0

        patient_risk_rows.append({
            "participant_id": pid,
            "trial_id": tid,
            "site_id": p["site_id"],
            "prediction_date": pred_date.date(),
            "outcome_window_start": pred_date.date(),
            "outcome_window_end": snap_date.date(),
            "age": p["age"],
            "medical_history_score": p["medical_history_score"],
            "previous_adverse_events": len(hist_events),
            "previous_serious_events": int(hist_events["is_serious"].sum()) if not hist_events.empty else 0,
            "visit_missed_count": int((hist_visits["visit_status"] == "overdue").sum()) if not hist_visits.empty else 0,
            "days_since_last_visit": int(max(0, days_since_v)),
            "current_medication_risk": p["current_medication_risk"],
            "future_sae": future_sae,
            "is_synthetic": True
        })

    patient_risk_df = pd.DataFrame(patient_risk_rows)

    # Save to disk
    datasets = {
        "trials.csv": trials_df,
        "research_sites.csv": sites_df,
        "trial_sites.csv": trial_sites_df,
        "sites.csv": trial_sites_df,  # Backward compatible alias for existing notebooks
        "participants.csv": participants_df,
        "visits.csv": visits_df,
        "safety_events.csv": safety_events_df,
        "patient_risk.csv": patient_risk_df
    }

    for fname, df in datasets.items():
        out_path = OUTPUT_DIR / fname
        df.to_csv(out_path, index=False)
        print(f"Saved {fname}: {len(df):,} records")

    # Generate metadata manifest
    metadata = {
        "generator_version": GENERATOR_VERSION,
        "generated_at": gen_time_iso,
        "random_seed": seed,
        "data_source": DATA_SOURCE,
        "number_of_trials": len(trials_df),
        "number_of_persistent_sites": len(sites_df),
        "number_of_trial_sites": len(trial_sites_df),
        "number_of_participants": len(participants_df),
        "number_of_visits": len(visits_df),
        "number_of_safety_events": len(safety_events_df),
        "number_of_patient_risk_records": len(patient_risk_df),
        "trial_delay_rate": float(trials_df["trial_delay"].mean()),
        "recruitment_shortfall_rate": float(trials_df["recruitment_shortfall"].mean()),
        "patient_sae_rate": float(patient_risk_df["future_sae"].mean()),
        "disclaimer": "All datasets and records are synthetic and intended for CTMS prototyping and expert review."
    }

    manifest_path = OUTPUT_DIR / "dataset_manifest.json"
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"Dataset manifest saved to {manifest_path}")
    print("Multi-Site Synthetic Data Generation successfully completed!")
    return datasets


if __name__ == "__main__":
    generate_all_datasets()
