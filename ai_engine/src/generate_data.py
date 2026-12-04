
"""
AyuTrack - Synthetic Clinical Trial Data Generator

Generates connected synthetic datasets for:
1. Clinical trials
2. Hospital sites
3. Participants
4. Monitoring visits
5. Adverse events
6. Patient-level SAE risk prediction records

All records are fictional and intended only for prototype development.
"""

import numpy as np
import pandas as pd
from pathlib import Path


# --------------------------------------------------
# 1. CONFIGURATION
# --------------------------------------------------

RANDOM_SEED = 42
NUMBER_OF_TRIALS = 300

rng = np.random.default_rng(RANDOM_SEED)

# Project root: ai_engine/
PROJECT_ROOT = Path(__file__).resolve().parents[1]

OUTPUT_DIR = PROJECT_ROOT / "data" / "synthetic"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

START_DATE = pd.Timestamp("2026-01-01")


# --------------------------------------------------
# 2. DATA STORAGE
# --------------------------------------------------

trials = []
sites = []
participants = []
visits = []
safety_events = []


# --------------------------------------------------
# 3. HELPER FUNCTIONS
# --------------------------------------------------

def sigmoid(value):
    """Convert a value into a probability between 0 and 1."""
    return 1 / (1 + np.exp(-np.clip(value, -20, 20)))


def random_date(start, end):
    """Generate a random date between two dates."""
    days = max((end - start).days, 0)
    return start + pd.Timedelta(days=int(rng.integers(0, days + 1)))


# --------------------------------------------------
# 4. GENERATE CLINICAL TRIALS
# --------------------------------------------------

print("Generating clinical trial data...")

for trial_number in range(1, NUMBER_OF_TRIALS + 1):

    trial_id = f"TRIAL_{trial_number:04d}"

    trial_start = START_DATE + pd.Timedelta(
        days=int(rng.integers(0, 180))
    )

    snapshot_date = trial_start + pd.Timedelta(days=180)

    number_of_sites = int(rng.integers(3, 7))

    trial_site_records = []

    for site_number in range(1, number_of_sites + 1):

        site_id = f"{trial_id}_SITE_{site_number:02d}"

        planned = int(rng.integers(30, 61))

        # Each site has a different recruitment capability.
        site_quality = rng.uniform(0.45, 0.95)

        activation_delay = int(
            rng.integers(0, 46)
        )

        enrollment_probability = np.clip(
            site_quality - activation_delay * 0.003,
            0.15,
            0.95
        )

        site_deviations = int(
            rng.poisson(1.0 + (1 - site_quality) * 5)
        )

        site_record = {
            "site_id": site_id,
            "trial_id": trial_id,
            "hospital_name": f"Hospital_{site_number:02d}",
            "planned_participants": planned,
            "site_quality": round(float(site_quality), 3),
            "activation_delay_days": activation_delay,
            "protocol_deviations": site_deviations
        }

        sites.append(site_record)
        trial_site_records.append(site_record)

        # ------------------------------------------
        # 5. GENERATE PARTICIPANTS
        # ------------------------------------------

        enrolled_count = 0

        for participant_number in range(1, planned + 1):

            participant_id = (
                f"{site_id}_P{participant_number:03d}"
            )

            is_enrolled = (
                rng.random() < enrollment_probability
            )

            if not is_enrolled:
                status = "screen_failed"
                enrollment_date = None

            else:
                enrolled_count += 1

                enrollment_day = int(
                    rng.integers(0, 181)
                )

                enrollment_date = (
                    trial_start
                    + pd.Timedelta(days=enrollment_day)
                )

                status_probability = rng.random()

                if status_probability < 0.10:
                    status = "withdrawn"
                elif status_probability < 0.25:
                    status = "completed"
                else:
                    status = "enrolled"

            # Synthetic baseline attributes for the patient SAE-risk prototype.
            # These are simulated fields, not validated clinical predictors.
            age = int(rng.integers(18, 76))
            medical_history_score = int(rng.integers(0, 6))
            current_medication_risk = int(rng.choice([0, 1], p=[0.65, 0.35]))

            participants.append({
                "participant_id": participant_id,
                "trial_id": trial_id,
                "site_id": site_id,
                "enrollment_date": (
                    enrollment_date.date()
                    if enrollment_date is not None
                    else None
                ),
                "participant_status": status,
                "age": age,
                "medical_history_score": medical_history_score,
                "current_medication_risk": current_medication_risk
            })

            if not is_enrolled:
                continue

            # --------------------------------------
            # 6. GENERATE MONITORING VISITS
            # --------------------------------------

            visit_completion_probability = np.clip(
                0.92 - (1 - site_quality) * 0.35,
                0.40,
                0.98
            )

            for visit_number, visit_day in enumerate(
                [30, 60, 90, 120], start=1
            ):

                planned_visit_date = (
                    enrollment_date
                    + pd.Timedelta(days=visit_day)
                )

                # Only include visits due by snapshot date.
                if planned_visit_date > snapshot_date:
                    continue

                completed = (
                    rng.random()
                    < visit_completion_probability
                )

                if completed:
                    visit_status = "completed"
                    max_delay = min(
                             7,
                            (snapshot_date - planned_visit_date).days
                        )
                    actual_visit_date = (
                        planned_visit_date
                        + pd.Timedelta(
                            days=int(rng.integers(0, max_delay + 1))
                        )
                    )
                    
                else:
                    visit_status = "overdue"
                    actual_visit_date = None

                visits.append({
                    "visit_id": (
                        f"{participant_id}_V{visit_number}"
                    ),
                    "trial_id": trial_id,
                    "site_id": site_id,
                    "participant_id": participant_id,
                    "visit_number": visit_number,
                    "planned_visit_date": (
                        planned_visit_date.date()
                    ),
                    "actual_visit_date": (
                        actual_visit_date.date()
                        if actual_visit_date is not None
                        else None
                    ),
                    "visit_status": visit_status
                })

            # --------------------------------------
            # 7. GENERATE ADVERSE EVENTS
            # --------------------------------------

            # Generate enough synthetic AE observations for a prototype.
            # SAE probability is influenced by simulated baseline risk factors.
            event_count = int(
                rng.poisson(0.80)
            )

            event_types = [
                "Nausea",
                "Headache",
                "Dizziness",
                "Fatigue",
                "Digestive_Disorder",
                "Skin_Reaction"
            ]

            for event_number in range(event_count):

                event_date = random_date(
                    enrollment_date,
                    snapshot_date
                )

                severity = rng.choice(
                    ["Mild", "Moderate", "Severe"],
                    p=[0.65, 0.28, 0.07]
                )

                synthetic_sae_probability = np.clip(
                    0.04
                    + (age - 18) / 57 * 0.07
                    + medical_history_score * 0.012
                    + current_medication_risk * 0.06,
                    0.04,
                    0.30
                )

                serious = (
                    rng.random() < synthetic_sae_probability
                    or severity == "Severe"
                )

                safety_events.append({
                    "event_id": (
                        f"{participant_id}_AE{event_number + 1}"
                    ),
                    "trial_id": trial_id,
                    "site_id": site_id,
                    "participant_id": participant_id,
                    "event_date": event_date.date(),
                    "event_type": str(
                        rng.choice(event_types)
                    ),
                    "severity": severity,
                    "is_serious": bool(serious)
                })

        site_record["enrolled_participants"] = enrolled_count

    # --------------------------------------------------
    # 8. CALCULATE TRIAL-LEVEL METRICS
    # --------------------------------------------------

    trial_site_ids = {
        site["site_id"] for site in trial_site_records
    }

    trial_participants = [
        p for p in participants
        if p["trial_id"] == trial_id
    ]

    trial_visits = [
        v for v in visits
        if v["trial_id"] == trial_id
    ]

    trial_events = [
        e for e in safety_events
        if e["trial_id"] == trial_id
    ]

    planned_total = sum(
        site["planned_participants"]
        for site in trial_site_records
    )

    enrolled_total = sum(
        site["enrolled_participants"]
        for site in trial_site_records
    )

    recruitment_rate = (
        enrolled_total / planned_total
        if planned_total > 0 else 0
    )

    completed_visits = sum(
        v["visit_status"] == "completed"
        for v in trial_visits
    )

    overdue_visits = sum(
        v["visit_status"] == "overdue"
        for v in trial_visits
    )

    total_visits = len(trial_visits)

    visit_completion_rate = (
        completed_visits / total_visits
        if total_visits > 0 else 0
    )

    protocol_deviations = sum(
        site["protocol_deviations"]
        for site in trial_site_records
    )

    mean_activation_delay = np.mean([
        site["activation_delay_days"]
        for site in trial_site_records
    ])

    adverse_event_count = len(trial_events)

    

    # --------------------------------------------------
    # 10. SAVE TRIAL RECORD
    # --------------------------------------------------

    trials.append({
        "trial_id": trial_id,
        "trial_start_date": trial_start.date(),
        "snapshot_date": snapshot_date.date(),
        "planned_participants": planned_total,
        "enrolled_participants": enrolled_total,
        "recruitment_rate": round(
            recruitment_rate, 4
        ),
        "number_of_sites": number_of_sites,
        "mean_site_activation_delay": round(
            float(mean_activation_delay), 2
        ),
        "protocol_deviations": protocol_deviations,
        "total_visits": total_visits,
        "completed_visits": completed_visits,
        "overdue_visits": overdue_visits,
        "visit_completion_rate": round(
            visit_completion_rate, 4
        ),
        "adverse_events": adverse_event_count,
        
    })


# --------------------------------------------------
# 9. GENERATE BALANCED PREDICTION TARGETS
# --------------------------------------------------

print("Generating balanced prediction targets...")

# Convert trial records into a DataFrame.
trials_df = pd.DataFrame(trials)


# Target proportions for synthetic data.
DELAY_RATE = 0.40
RECRUITMENT_SHORTFALL_RATE = 0.35


def standardize(series):
    """Standardize numerical features."""
    std = series.std(ddof=0)

    if std == 0:
        return series * 0

    return (series - series.mean()) / std


def generate_binary_labels(risk_scores, positive_rate):
    """
    Assign positive labels to the highest-risk records.

    This controls class proportions while preserving
    the relationship between risk factors and labels.
    """

    number_of_positive = round(
        len(risk_scores) * positive_rate
    )

    ranks = risk_scores.rank(
        method="first",
        ascending=False
    )

    return (
        ranks <= number_of_positive
    ).astype(int)


# --------------------------------------------
# A. TRIAL DELAY RISK SCORE
# --------------------------------------------

delay_risk_score = (

    0.30 * standardize(
        1 - trials_df["recruitment_rate"]
    )

    + 0.15 * standardize(
        trials_df["mean_site_activation_delay"]
    )

    + 0.25 * standardize(
        trials_df["overdue_visits"]
    )

    + 0.15 * standardize(
        trials_df["protocol_deviations"]
    )

    + 0.15 * standardize(
        1 - trials_df["visit_completion_rate"]
    )

    + rng.normal(
        0, 0.20, len(trials_df)
    )
)


# --------------------------------------------
# B. RECRUITMENT SHORTFALL RISK SCORE
# --------------------------------------------

recruitment_risk_score = (

    0.75 * standardize(
        1 - trials_df["recruitment_rate"]
    )

    + 0.25 * standardize(
        trials_df["mean_site_activation_delay"]
    )

    + rng.normal(
        0, 0.20, len(trials_df)
    )
)


# --------------------------------------------
# C. GENERATE FINAL TARGET LABELS
# --------------------------------------------

trials_df["trial_delay"] = generate_binary_labels(
    delay_risk_score,
    DELAY_RATE
)

trials_df["recruitment_shortfall"] = generate_binary_labels(
    recruitment_risk_score,
    RECRUITMENT_SHORTFALL_RATE
)


# --------------------------------------------
# D. VERIFY TARGET DISTRIBUTIONS
# --------------------------------------------

print("\nUpdated Trial Delay Distribution:")
print(trials_df["trial_delay"].value_counts())

print("\nUpdated Recruitment Shortfall Distribution:")
print(
    trials_df["recruitment_shortfall"].value_counts()
)

print("\nTrial Delay Percentages:")
print(
    trials_df["trial_delay"].value_counts(normalize=True) * 100
)

print("\nRecruitment Shortfall Percentages:")
print(
    trials_df["recruitment_shortfall"].value_counts(normalize=True) * 100
)



# --------------------------------------------------
# 11. CONVERT DATA INTO DATAFRAMES
# --------------------------------------------------

# --------------------------------------------------
# 11. BUILD PATIENT-LEVEL SAE RISK DATASET
# --------------------------------------------------

print("\\nBuilding patient-level SAE risk dataset...")

participants_df = pd.DataFrame(participants)
visits_df = pd.DataFrame(visits)
safety_events_df = pd.DataFrame(safety_events)

trial_snapshot_dates = trials_df.set_index("trial_id")["snapshot_date"].to_dict()
events_by_participant = {
    participant_id: group.copy()
    for participant_id, group in safety_events_df.groupby("participant_id")
}
visits_by_participant = {
    participant_id: group.copy()
    for participant_id, group in visits_df.groupby("participant_id")
}
patient_risk_rows = []

for participant in participants:
    # Screen failures have no clinical follow-up and are excluded.
    if participant["enrollment_date"] is None:
        continue

    participant_id = participant["participant_id"]
    trial_id = participant["trial_id"]
    enrollment_date = pd.Timestamp(participant["enrollment_date"])
    snapshot_date = pd.Timestamp(trial_snapshot_dates[trial_id])

    # Predict 30 days before the trial snapshot. Events in the following
    # 30 days form the outcome window.
    prediction_date = snapshot_date - pd.Timedelta(days=30)

    # Participant must already be enrolled at prediction time.
    if enrollment_date > prediction_date:
        continue

    patient_events = events_by_participant.get(
        participant_id, safety_events_df.iloc[0:0].copy()
    )
    patient_visits = visits_by_participant.get(
        participant_id, visits_df.iloc[0:0].copy()
    )

    patient_events["event_date"] = pd.to_datetime(patient_events["event_date"])
    patient_visits["planned_visit_date"] = pd.to_datetime(
        patient_visits["planned_visit_date"]
    )
    patient_visits["actual_visit_date"] = pd.to_datetime(
        patient_visits["actual_visit_date"]
    )

    historical_events = patient_events[
        patient_events["event_date"] <= prediction_date
    ]
    future_events = patient_events[
        (patient_events["event_date"] > prediction_date)
        & (patient_events["event_date"] <= snapshot_date)
    ]

    historical_visits = patient_visits[
        patient_visits["planned_visit_date"] <= prediction_date
    ]
    completed_historical_visits = historical_visits[
        (historical_visits["visit_status"] == "completed")
        & historical_visits["actual_visit_date"].notna()
        & (historical_visits["actual_visit_date"] <= prediction_date)
    ]

    if not completed_historical_visits.empty:
        last_visit_date = completed_historical_visits["actual_visit_date"].max()
        days_since_last_visit = (prediction_date - last_visit_date).days
    else:
        days_since_last_visit = (prediction_date - enrollment_date).days

    future_sae = int(
        (
            (future_events["is_serious"] == True)
        ).any()
    )

    patient_risk_rows.append({
        "participant_id": participant_id,
        "trial_id": trial_id,
        "site_id": participant["site_id"],
        "prediction_date": prediction_date.date(),
        "age": participant["age"],
        "medical_history_score": participant["medical_history_score"],
        "previous_adverse_events": len(historical_events),
        "previous_serious_events": int(
            historical_events["is_serious"].astype(bool).sum()
        ),
        "visit_missed_count": int(
            (historical_visits["visit_status"] == "overdue").sum()
        ),
        "days_since_last_visit": int(days_since_last_visit),
        "current_medication_risk": participant["current_medication_risk"],
        "future_sae": future_sae
    })

patient_risk_df = pd.DataFrame(patient_risk_rows)

print("\\nPatient SAE target distribution:")
print(patient_risk_df["future_sae"].value_counts(dropna=False))
print("\\nPatient SAE target percentages:")
print((patient_risk_df["future_sae"].value_counts(normalize=True) * 100).round(2))


# --------------------------------------------------
# 12. CONVERT DATA INTO DATAFRAMES
# --------------------------------------------------

datasets = {
    "trials.csv": trials_df,
    "sites.csv": pd.DataFrame(sites),
    "participants.csv": participants_df,
    "visits.csv": visits_df,
    "safety_events.csv": safety_events_df,
    "patient_risk.csv": patient_risk_df
}


# --------------------------------------------------
# 13. SAVE CSV FILES
# --------------------------------------------------

print("\nSaving synthetic datasets...")

for filename, dataframe in datasets.items():

    output_path = OUTPUT_DIR / filename

    dataframe.to_csv(
        output_path,
        index=False
    )

    print(
        f"{filename}: {len(dataframe)} records saved"
    )


# --------------------------------------------------
# 14. DATASET SUMMARY
# --------------------------------------------------

print("\n" + "=" * 50)
print("AYUTRACK SYNTHETIC DATA GENERATION COMPLETE")
print("=" * 50)

for filename, dataframe in datasets.items():

    print(
        f"{filename:<25} {len(dataframe):>8} rows"
    )

print("\nTrial Delay Distribution:")
print(
    datasets["trials.csv"]["trial_delay"].value_counts()
)

print("\nRecruitment Shortfall Distribution:")
print(
    datasets["trials.csv"][
        "recruitment_shortfall"
    ].value_counts()
)

print("\nOutput directory:")
print(OUTPUT_DIR)

print("\nAll datasets generated successfully!")
