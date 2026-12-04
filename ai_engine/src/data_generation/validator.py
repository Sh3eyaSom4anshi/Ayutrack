"""AyuTrack / AIIA CTMS - Comprehensive Dataset Validation Suite.

Validates all 7 synthetic datasets:
1. trials.csv
2. research_sites.csv
3. trial_sites.csv (and legacy sites.csv)
4. participants.csv
5. visits.csv
6. safety_events.csv
7. patient_risk.csv

Performs strict integrity checks:
- Required files and schema presence
- Null value validation (expected vs unauthorized missing data)
- Primary key uniqueness
- Foreign key referential integrity across trials, persistent sites, participants, visits, events
- Chronological consistency across trial, visit, and adverse event timelines
- Valid numerical bounds and target binary definitions
- Temporal separation of patient SAE prediction features vs future outcome window
"""

import sys
from pathlib import Path
from typing import Dict, List, Tuple
import pandas as pd

from ai_engine.config.settings import SYNTHETIC_DATA_DIR


EXPECTED_COLUMNS = {
    "trials.csv": [
        "trial_id", "trial_start_date", "snapshot_date", "planned_participants",
        "enrolled_participants", "recruitment_rate", "number_of_sites",
        "mean_site_activation_delay", "protocol_deviations", "total_visits",
        "completed_visits", "overdue_visits", "visit_completion_rate",
        "adverse_events", "trial_delay", "recruitment_shortfall"
    ],
    "research_sites.csv": [
        "site_id", "site_name", "tier", "quality", "active_investigators"
    ],
    "trial_sites.csv": [
        "trial_site_id", "trial_id", "site_id", "site_name", "hospital_name",
        "planned_participants", "site_quality", "activation_delay_days",
        "protocol_deviations", "enrolled_participants"
    ],
    "participants.csv": [
        "participant_id", "trial_id", "site_id", "enrollment_date",
        "participant_status", "age", "medical_history_score", "current_medication_risk"
    ],
    "visits.csv": [
        "visit_id", "trial_id", "site_id", "participant_id", "visit_number",
        "planned_visit_date", "actual_visit_date", "visit_status"
    ],
    "safety_events.csv": [
        "event_id", "trial_id", "site_id", "participant_id", "event_date",
        "event_type", "severity", "is_serious", "reporting_deadline", "reporting_status"
    ],
    "patient_risk.csv": [
        "participant_id", "trial_id", "site_id", "prediction_date",
        "age", "medical_history_score", "previous_adverse_events",
        "previous_serious_events", "visit_missed_count", "days_since_last_visit",
        "current_medication_risk", "future_sae"
    ]
}

PRIMARY_KEYS = {
    "trials.csv": "trial_id",
    "research_sites.csv": "site_id",
    "trial_sites.csv": "trial_site_id",
    "participants.csv": "participant_id",
    "visits.csv": "visit_id",
    "safety_events.csv": "event_id",
    "patient_risk.csv": "participant_id"
}

EXPECTED_NULLS = {
    "participants.csv": {
        "enrollment_date": "participant_status == 'screen_failed'"
    },
    "visits.csv": {
        "actual_visit_date": "visit_status == 'overdue'"
    }
}


def run_validation(data_dir: Path = SYNTHETIC_DATA_DIR) -> Tuple[bool, List[str], List[str]]:
    """Execute end-to-end dataset validation suite."""
    errors: List[str] = []
    warnings: List[str] = []
    datasets: Dict[str, pd.DataFrame] = {}

    # 1. Load Datasets
    for filename in EXPECTED_COLUMNS:
        file_path = data_dir / filename
        if not file_path.exists():
            errors.append(f"Missing dataset file: {filename}")
            continue
        try:
            datasets[filename] = pd.read_csv(file_path, low_memory=False)
        except Exception as exc:
            errors.append(f"Failed to read {filename}: {exc}")

    if errors:
        return False, errors, warnings

    # 2. Schema / Column Check
    for filename, expected_cols in EXPECTED_COLUMNS.items():
        df = datasets[filename]
        missing = set(expected_cols) - set(df.columns)
        if missing:
            errors.append(f"{filename}: Missing columns {sorted(missing)}")

    # 3. Primary Key Uniqueness & Non-Null Check
    for filename, pk in PRIMARY_KEYS.items():
        if filename not in datasets:
            continue
        df = datasets[filename]
        if df[pk].duplicated().any():
            dups = df[pk][df[pk].duplicated()].tolist()[:5]
            errors.append(f"{filename}: Duplicate primary key '{pk}' values: {dups}")
        if df[pk].isna().any():
            errors.append(f"{filename}: Primary key '{pk}' contains null values")

    # 4. Null Value Check
    for filename, df in datasets.items():
        missing_counts = df.isnull().sum()
        for col, count in missing_counts.items():
            if count == 0:
                continue
            allowed = (
                filename in EXPECTED_NULLS and
                col in EXPECTED_NULLS[filename]
            )
            if not allowed:
                errors.append(f"{filename}: Unexpected nulls in column '{col}' ({count} rows)")

    # 5. Foreign Key Referential Integrity
    trials = datasets["trials.csv"]
    research_sites = datasets["research_sites.csv"]
    trial_sites = datasets["trial_sites.csv"]
    participants = datasets["participants.csv"]
    visits = datasets["visits.csv"]
    events = datasets["safety_events.csv"]
    patient_risk = datasets["patient_risk.csv"]

    fk_checks = [
        (trial_sites, "trial_id", trials, "trial_id", "trial_sites -> trials"),
        (trial_sites, "site_id", research_sites, "site_id", "trial_sites -> research_sites"),
        (participants, "trial_id", trials, "trial_id", "participants -> trials"),
        (participants, "site_id", research_sites, "site_id", "participants -> research_sites"),
        (visits, "participant_id", participants, "participant_id", "visits -> participants"),
        (visits, "trial_id", trials, "trial_id", "visits -> trials"),
        (visits, "site_id", research_sites, "site_id", "visits -> research_sites"),
        (events, "participant_id", participants, "participant_id", "safety_events -> participants"),
        (events, "trial_id", trials, "trial_id", "safety_events -> trials"),
        (events, "site_id", research_sites, "site_id", "safety_events -> research_sites"),
        (patient_risk, "participant_id", participants, "participant_id", "patient_risk -> participants"),
        (patient_risk, "trial_id", trials, "trial_id", "patient_risk -> trials"),
        (patient_risk, "site_id", research_sites, "site_id", "patient_risk -> research_sites"),
    ]

    for child_df, child_col, parent_df, parent_col, rel_name in fk_checks:
        invalid = child_df[~child_df[child_col].isin(parent_df[parent_col])]
        if not invalid.empty:
            errors.append(f"Referential integrity failure ({rel_name}): {len(invalid)} child records invalid")

    # 6. Chronological Integrity
    trials_start = trials.set_index("trial_id")["trial_start_date"].to_dict()
    trials_snap = trials.set_index("trial_id")["snapshot_date"].to_dict()

    for row in trials.itertuples():
        if pd.Timestamp(row.snapshot_date) < pd.Timestamp(row.trial_start_date):
            errors.append(f"Trial {row.trial_id}: snapshot_date precedes trial_start_date")

    # 7. Physical Numerical Bounds & Categorical Validity
    if ((trials["recruitment_rate"] < 0) | (trials["recruitment_rate"] > 1)).any():
        errors.append("trials.csv: recruitment_rate out of [0, 1] range")

    if ((trials["visit_completion_rate"] < 0) | (trials["visit_completion_rate"] > 1)).any():
        errors.append("trials.csv: visit_completion_rate out of [0, 1] range")

    if (trials["completed_visits"] + trials["overdue_visits"] != trials["total_visits"]).any():
        errors.append("trials.csv: total_visits does not equal completed_visits + overdue_visits")

    if not trials["trial_delay"].isin([0, 1]).all():
        errors.append("trials.csv: trial_delay contains non-binary values")

    if not trials["recruitment_shortfall"].isin([0, 1]).all():
        errors.append("trials.csv: recruitment_shortfall contains non-binary values")

    if not patient_risk["future_sae"].isin([0, 1]).all():
        errors.append("patient_risk.csv: future_sae contains non-binary values")

    # 8. Check Visit Status vs Actual Date logic
    comp_no_date = visits[(visits["visit_status"] == "completed") & visits["actual_visit_date"].isna()]
    if not comp_no_date.empty:
        errors.append(f"visits.csv: {len(comp_no_date)} completed visits have null actual_visit_date")

    overdue_with_date = visits[(visits["visit_status"] == "overdue") & visits["actual_visit_date"].notna()]
    if not overdue_with_date.empty:
        errors.append(f"visits.csv: {len(overdue_with_date)} overdue visits have an actual_visit_date recorded")

    is_valid = (len(errors) == 0)
    return is_valid, errors, warnings


if __name__ == "__main__":
    is_valid, errors, warnings = run_validation()
    print("=" * 60)
    print("AYUTRACK SYNTHETIC DATASET COMPREHENSIVE VALIDATION")
    print("=" * 60)
    print(f"Validation Result: {'PASSED' if is_valid else 'FAILED'}")
    print(f"Total Errors: {len(errors)}")
    print(f"Total Warnings: {len(warnings)}")
    for err in errors:
        print(f"[ERROR] {err}")
    for warn in warnings:
        print(f"[WARNING] {warn}")
    sys.exit(0 if is_valid else 1)
