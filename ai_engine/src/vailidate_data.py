
"""
AyuTrack - Synthetic Dataset Validation

Validates:
1. Required files and columns
2. Missing values
3. Duplicate primary keys
4. Foreign-key relationships
5. Date consistency
6. Numerical constraints
7. Target label validity

Exit code:
0 = Validation passed
1 = Validation errors found
"""

import sys
from pathlib import Path

import pandas as pd


# --------------------------------------------------
# 1. CONFIGURATION
# --------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = PROJECT_ROOT / "data" / "synthetic"

EXPECTED_COLUMNS = {
    "trials.csv": [
        "trial_id",
        "trial_start_date",
        "snapshot_date",
        "planned_participants",
        "enrolled_participants",
        "recruitment_rate",
        "number_of_sites",
        "mean_site_activation_delay",
        "protocol_deviations",
        "total_visits",
        "completed_visits",
        "overdue_visits",
        "visit_completion_rate",
        "adverse_events",
        "trial_delay",
        "recruitment_shortfall"
    ],

    "sites.csv": [
        "site_id",
        "trial_id",
        "hospital_name",
        "planned_participants",
        "site_quality",
        "activation_delay_days",
        "protocol_deviations",
        "enrolled_participants"
    ],

    "participants.csv": [
        "participant_id",
        "trial_id",
        "site_id",
        "enrollment_date",
        "participant_status"
    ],

    "visits.csv": [
        "visit_id",
        "trial_id",
        "site_id",
        "participant_id",
        "visit_number",
        "planned_visit_date",
        "actual_visit_date",
        "visit_status"
    ],

    "safety_events.csv": [
        "event_id",
        "trial_id",
        "site_id",
        "participant_id",
        "event_date",
        "event_type",
        "severity",
        "is_serious"
    ]
}


PRIMARY_KEYS = {
    "trials.csv": "trial_id",
    "sites.csv": "site_id",
    "participants.csv": "participant_id",
    "visits.csv": "visit_id",
    "safety_events.csv": "event_id"
}


# --------------------------------------------------
# 2. LOAD DATASETS
# --------------------------------------------------

print("\n" + "=" * 60)
print("AYUTRACK DATA VALIDATION")
print("=" * 60)

datasets = {}
errors = []
warnings = []


for filename in EXPECTED_COLUMNS:

    file_path = DATA_DIR / filename

    if not file_path.exists():
        errors.append(f"Missing file: {filename}")
        continue

    try:
        datasets[filename] = pd.read_csv(
            file_path,
            low_memory=False
        )

        print(
            f"[LOADED] {filename}: "
            f"{len(datasets[filename])} records"
        )

    except Exception as exc:
        errors.append(
            f"Could not read {filename}: {exc}"
        )


if errors:
    print("\nERROR: Dataset loading failed.")

    for error in errors:
        print("[ERROR]", error)

    sys.exit(1)


# --------------------------------------------------
# 3. CHECK EXPECTED COLUMNS
# --------------------------------------------------

print("\n[1] CHECKING EXPECTED COLUMNS")

for filename, expected in EXPECTED_COLUMNS.items():

    df = datasets[filename]

    missing_columns = set(expected) - set(df.columns)

    if missing_columns:

        errors.append(
            f"{filename}: Missing columns "
            f"{sorted(missing_columns)}"
        )

    else:

        print(f"[PASS] {filename}: All columns present")


# Stop if required columns are missing.
if errors:
    for error in errors:
        print("[ERROR]", error)

    sys.exit(1)


# --------------------------------------------------
# 4. CHECK MISSING VALUES
# --------------------------------------------------

print("\n[2] CHECKING MISSING VALUES")

# These missing values are expected by design.
EXPECTED_NULLS = {
    "participants.csv": {
        "enrollment_date": "participant_status == screen_failed"
    },

    "visits.csv": {
        "actual_visit_date": "visit_status == overdue"
    }
}


for filename, df in datasets.items():

    missing = df.isnull().sum()

    unexpected_missing = {}

    for column, count in missing.items():

        if count == 0:
            continue

        allowed = False

        if filename in EXPECTED_NULLS:
            if column in EXPECTED_NULLS[filename]:
                allowed = True

        if allowed:
            print(
                f"[EXPECTED] {filename}.{column}: "
                f"{count} null values"
            )

        else:
            unexpected_missing[column] = int(count)

    if unexpected_missing:

        errors.append(
            f"{filename}: Unexpected missing values "
            f"{unexpected_missing}"
        )

    else:

        print(f"[PASS] {filename}: No unexpected missing values")


# Validate conditional null rules.

participants = datasets["participants.csv"]
visits = datasets["visits.csv"]

invalid_participant_dates = participants[
    (
        participants["participant_status"] == "screen_failed"
    ) != participants["enrollment_date"].isna()
]

if not invalid_participant_dates.empty:
    errors.append(
        "Participant enrollment_date null values "
        "do not match screen_failed status"
    )

invalid_visit_dates = visits[
    (
        visits["visit_status"] == "overdue"
    ) != visits["actual_visit_date"].isna()
]

if not invalid_visit_dates.empty:
    errors.append(
        "Visit actual_visit_date null values "
        "do not match overdue status"
    )


# --------------------------------------------------
# 5. CHECK DUPLICATE PRIMARY KEYS
# --------------------------------------------------

print("\n[3] CHECKING DUPLICATE PRIMARY KEYS")

for filename, primary_key in PRIMARY_KEYS.items():

    df = datasets[filename]

    duplicate_count = df[primary_key].duplicated().sum()

    null_count = df[primary_key].isna().sum()

    if duplicate_count > 0 or null_count > 0:

        errors.append(
            f"{filename}: {duplicate_count} duplicate "
            f"and {null_count} null primary keys"
        )

    else:

        print(
            f"[PASS] {filename}: "
            f"{primary_key} is unique"
        )


# --------------------------------------------------
# 6. CHECK FOREIGN KEY RELATIONSHIPS
# --------------------------------------------------

print("\n[4] CHECKING FOREIGN KEY RELATIONSHIPS")

trials = datasets["trials.csv"]
sites = datasets["sites.csv"]
participants = datasets["participants.csv"]
visits = datasets["visits.csv"]
events = datasets["safety_events.csv"]


def check_foreign_key(
    child_df,
    child_column,
    parent_df,
    parent_column,
    relationship_name
):

    invalid = child_df[
        ~child_df[child_column].isin(
            parent_df[parent_column]
        )
    ]

    if not invalid.empty:

        errors.append(
            f"{relationship_name}: "
            f"{len(invalid)} invalid references"
        )

    else:

        print(
            f"[PASS] {relationship_name}"
        )


check_foreign_key(
    sites, "trial_id",
    trials, "trial_id",
    "Sites -> Trials"
)

check_foreign_key(
    participants, "trial_id",
    trials, "trial_id",
    "Participants -> Trials"
)

check_foreign_key(
    participants, "site_id",
    sites, "site_id",
    "Participants -> Sites"
)

check_foreign_key(
    visits, "trial_id",
    trials, "trial_id",
    "Visits -> Trials"
)

check_foreign_key(
    visits, "site_id",
    sites, "site_id",
    "Visits -> Sites"
)

check_foreign_key(
    visits, "participant_id",
    participants, "participant_id",
    "Visits -> Participants"
)

check_foreign_key(
    events, "trial_id",
    trials, "trial_id",
    "Safety Events -> Trials"
)

check_foreign_key(
    events, "site_id",
    sites, "site_id",
    "Safety Events -> Sites"
)

check_foreign_key(
    events, "participant_id",
    participants, "participant_id",
    "Safety Events -> Participants"
)


# Check that child records reference the same trial/site
# as their associated participant.

participant_lookup = participants.set_index(
    "participant_id"
)[["trial_id", "site_id"]]

for filename, df in [
    ("visits.csv", visits),
    ("safety_events.csv", events)
]:

    mapped = df["participant_id"].map(
        participant_lookup["trial_id"]
    )

    mapped_sites = df["participant_id"].map(
        participant_lookup["site_id"]
    )

    invalid = (
        (df["trial_id"] != mapped)
        | (df["site_id"] != mapped_sites)
    )

    if invalid.any():

        errors.append(
            f"{filename}: {invalid.sum()} records "
            "have inconsistent participant, trial or site IDs"
        )

    else:

        print(
            f"[PASS] {filename}: "
            "Participant relationships are consistent"
        )


# --------------------------------------------------
# 7. CHECK DATE CONSISTENCY
# --------------------------------------------------

print("\n[5] CHECKING DATE CONSISTENCY")

date_columns = {
    "trials.csv": [
        "trial_start_date",
        "snapshot_date"
    ],

    "participants.csv": [
        "enrollment_date"
    ],

    "visits.csv": [
        "planned_visit_date",
        "actual_visit_date"
    ],

    "safety_events.csv": [
        "event_date"
    ]
}


for filename, columns in date_columns.items():

    df = datasets[filename]

    for column in columns:

        parsed = pd.to_datetime(
            df[column],
            errors="coerce"
        )

        invalid = df[column].notna() & parsed.isna()

        if invalid.any():

            errors.append(
                f"{filename}.{column}: "
                f"{invalid.sum()} invalid dates"
            )

        else:

            print(
                f"[PASS] {filename}.{column}"
            )


# Convert date columns for comparisons.

for filename, columns in date_columns.items():

    for column in columns:

        datasets[filename][column] = pd.to_datetime(
            datasets[filename][column],
            errors="coerce"
        )


# Trial snapshot must not precede trial start.

invalid_trial_dates = trials[
    trials["snapshot_date"] < trials["trial_start_date"]
]

if not invalid_trial_dates.empty:
    errors.append("Trial snapshot precedes trial start date")


# Participant enrollment must be within trial period.

participant_dates = participants.merge(
    trials[["trial_id", "trial_start_date", "snapshot_date"]],
    on="trial_id",
    how="left"
)

invalid_enrollment = participant_dates[
    participant_dates["enrollment_date"].notna()
    & (
        (participant_dates["enrollment_date"]
         < participant_dates["trial_start_date"])
        | (participant_dates["enrollment_date"]
           > participant_dates["snapshot_date"])
    )
]

if not invalid_enrollment.empty:
    errors.append(
        f"{len(invalid_enrollment)} participants "
        "have enrollment dates outside trial period"
    )


# Visit dates must be chronologically consistent.

visit_dates = visits.merge(
    trials[["trial_id", "snapshot_date"]],
    on="trial_id",
    how="left"
)

invalid_visits = visit_dates[
    (
        visit_dates["actual_visit_date"].notna()
        & (
            (visit_dates["actual_visit_date"]
             < visit_dates["planned_visit_date"])
            | (visit_dates["actual_visit_date"]
               > visit_dates["snapshot_date"])
        )
    )
]

if not invalid_visits.empty:
    errors.append(
        f"{len(invalid_visits)} visits have invalid "
        "actual visit dates"
    )


# Safety event must occur during participant's trial period.

event_dates = events.merge(
    participants[
        ["participant_id", "enrollment_date"]
    ],
    on="participant_id",
    how="left"
).merge(
    trials[["trial_id", "snapshot_date"]],
    on="trial_id",
    how="left"
)

invalid_events = event_dates[
    (event_dates["event_date"]
     < event_dates["enrollment_date"])
    | (event_dates["event_date"]
       > event_dates["snapshot_date"])
]

if not invalid_events.empty:
    errors.append(
        f"{len(invalid_events)} safety events "
        "have dates outside valid trial period"
    )

print("[PASS] Date consistency checks completed")


# --------------------------------------------------
# 8. CHECK NUMERICAL CONSTRAINTS
# --------------------------------------------------

print("\n[6] CHECKING NUMERICAL CONSTRAINTS")


def check_non_negative(df, columns, filename):

    for column in columns:

        invalid = df[column].isna() | (df[column] < 0)

        if invalid.any():

            errors.append(
                f"{filename}.{column}: "
                "Negative or missing values"
            )

        else:

            print(
                f"[PASS] {filename}.{column}"
            )


check_non_negative(
    trials,
    [
        "planned_participants",
        "enrolled_participants",
        "number_of_sites",
        "mean_site_activation_delay",
        "protocol_deviations",
        "total_visits",
        "completed_visits",
        "overdue_visits",
        "adverse_events"
    ],
    "trials.csv"
)

check_non_negative(
    sites,
    [
        "planned_participants",
        "activation_delay_days",
        "protocol_deviations",
        "enrolled_participants"
    ],
    "sites.csv"
)

check_non_negative(
    visits,
    ["visit_number"],
    "visits.csv"
)


# Rate columns must be between 0 and 1.

for filename, df, columns in [
    (
        "trials.csv",
        trials,
        ["recruitment_rate", "visit_completion_rate"]
    ),
    (
        "sites.csv",
        sites,
        ["site_quality"]
    )
]:

    for column in columns:

        invalid = (
            df[column].isna()
            | ~df[column].between(0, 1)
        )

        if invalid.any():

            errors.append(
                f"{filename}.{column}: "
                "Values must be between 0 and 1"
            )

        else:

            print(
                f"[PASS] {filename}.{column} range"
            )


# Enrolled participants cannot exceed planned participants.

if (
    trials["enrolled_participants"]
    > trials["planned_participants"]
).any():

    errors.append(
        "Trials: Enrolled participants exceed planned participants"
    )


if (
    sites["enrolled_participants"]
    > sites["planned_participants"]
).any():

    errors.append(
        "Sites: Enrolled participants exceed planned participants"
    )


# Visit counts must be internally consistent.

if (
    trials["completed_visits"]
    + trials["overdue_visits"]
    != trials["total_visits"]
).any():

    errors.append(
        "Trials: Visit counts do not match total visits"
    )


# Check site-level aggregates against trial-level metrics.

site_totals = sites.groupby("trial_id").agg(
    site_count=("site_id", "count"),
    planned=("planned_participants", "sum"),
    enrolled=("enrolled_participants", "sum")
)

trial_comparison = trials.set_index("trial_id").join(
    site_totals,
    rsuffix="_site"
)

for trial_column, site_column in [
    ("number_of_sites", "site_count"),
    ("planned_participants", "planned"),
    ("enrolled_participants", "enrolled")
]:

    if not (
        trial_comparison[trial_column]
        == trial_comparison[site_column]
    ).all():

        errors.append(
            f"Trial/site aggregate mismatch: {trial_column}"
        )

    else:

        print(
            f"[PASS] Trial/site aggregate: {trial_column}"
        )


# --------------------------------------------------
# 9. CHECK TARGET LABELS
# --------------------------------------------------

print("\n[7] CHECKING TARGET LABELS")

TARGET_COLUMNS = [
    "trial_delay",
    "recruitment_shortfall"
]

for column in TARGET_COLUMNS:

    invalid = ~trials[column].isin([0, 1])

    if invalid.any():

        errors.append(
            f"{column}: Invalid labels found"
        )

    else:

        print(
            f"[PASS] {column}: Only binary labels present"
        )

    print(
        f"\n{column} distribution:\n"
        f"{trials[column].value_counts().sort_index()}"
    )


# --------------------------------------------------
# 10. CHECK CATEGORICAL VALUES
# --------------------------------------------------

print("\n[8] CHECKING CATEGORICAL VALUES")

allowed_categories = {
    "participants.csv": {
        "participant_status": [
            "screen_failed",
            "withdrawn",
            "completed",
            "enrolled"
        ]
    },

    "visits.csv": {
        "visit_status": [
            "completed",
            "overdue"
        ]
    },

    "safety_events.csv": {
        "severity": [
            "Mild",
            "Moderate",
            "Severe"
        ]
    }
}

for filename, rules in allowed_categories.items():

    df = datasets[filename]

    for column, allowed in rules.items():

        invalid = ~df[column].isin(allowed)

        if invalid.any():

            errors.append(
                f"{filename}.{column}: "
                "Unexpected categories found"
            )

        else:

            print(
                f"[PASS] {filename}.{column}"
            )


# --------------------------------------------------
# 11. FINAL VALIDATION REPORT
# --------------------------------------------------

print("\n" + "=" * 60)
print("AYUTRACK VALIDATION REPORT")
print("=" * 60)

for filename, df in datasets.items():

    print(
        f"{filename:<25} {len(df):>10} records"
    )

print("\nTotal Errors:", len(errors))
print("Total Warnings:", len(warnings))

if errors:

    print("\nVALIDATION FAILED")

    for error in errors:
        print("[ERROR]", error)

    print("\nFix the errors before proceeding to EDA.")

    sys.exit(1)

else:

    print("\nALL VALIDATION CHECKS PASSED")

    print(
        "Datasets are ready for exploratory data analysis."
    )

    sys.exit(0)
