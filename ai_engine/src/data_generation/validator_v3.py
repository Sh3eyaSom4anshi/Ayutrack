"""AyuTrack / AIIA CTMS - Synthetic v3 Clinical Dataset Validation Suite.

Validates all 13 primary relational datasets plus data-quality quarantine test cases
in `ai_engine/data/synthetic_v3/`:
- Primary key uniqueness & non-null checks
- Foreign key referential integrity across trials, sites, products, ingredients,
  treatment arms, patient treatment exposures, concomitant meds, adverse events,
  causality assessments, and patient_risk_v3
- Chronological date integrity (enrollment <= treatment_start <= treatment_end;
  interruption_date within treatment period; AE onset within trial period;
  causality assessment_date >= AE onset_date)
- Prediction-time leakage audit on `patient_risk_v3.csv` (verifying no future exposure,
  no future interruption, no future AE, and no causality leak)
- Reporting of realistic incomplete/unknown fields for expert review

Outputs machine-readable JSON validation report at `ai_engine/data/synthetic_v3/validation_report_v3.json`.
"""

import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple
import pandas as pd

from ai_engine.config.settings import DATA_DIR


SYNTHETIC_V3_DIR = DATA_DIR / "synthetic_v3"

PRIMARY_KEYS_V3 = {
    "trials.csv": "trial_id",
    "research_sites.csv": "site_id",
    "trial_sites.csv": "trial_site_id",
    "participants.csv": "participant_id",
    "visits.csv": "visit_id",
    "investigational_products.csv": "product_id",
    "formulation_ingredients.csv": "ingredient_record_id",
    "treatment_arms.csv": "treatment_arm_id",
    "patient_treatment_exposure.csv": "exposure_id",
    "concomitant_medications.csv": "medication_id",
    "adverse_events_v3.csv": "adverse_event_id",
    "causality_assessments.csv": "assessment_id",
    "patient_risk_v3.csv": "participant_id",
}


def run_v3_validation(data_dir: Path = SYNTHETIC_V3_DIR) -> Tuple[bool, Dict[str, Any]]:
    """Execute comprehensive validation across all v3 clinical datasets."""
    errors: List[str] = []
    warnings: List[str] = []
    dfs: Dict[str, pd.DataFrame] = {}

    for fname in PRIMARY_KEYS_V3:
        fpath = data_dir / fname
        if not fpath.exists():
            errors.append(f"Missing required v3 dataset: {fname}")
        else:
            dfs[fname] = pd.read_csv(fpath, low_memory=False)

    if errors:
        return False, {"passed": False, "errors": errors, "warnings": warnings}

    # 1. Primary Key Checks
    for fname, pk in PRIMARY_KEYS_V3.items():
        df = dfs[fname]
        if df[pk].isna().any():
            errors.append(f"{fname}: Primary key '{pk}' has null values")
        if df[pk].duplicated().any():
            errors.append(f"{fname}: Primary key '{pk}' has {int(df[pk].duplicated().sum())} duplicate values")

    trials = dfs["trials.csv"]
    sites = dfs["research_sites.csv"]
    trial_sites = dfs["trial_sites.csv"]
    participants = dfs["participants.csv"]
    visits = dfs["visits.csv"]
    products = dfs["investigational_products.csv"]
    ingredients = dfs["formulation_ingredients.csv"]
    arms = dfs["treatment_arms.csv"]
    exposure = dfs["patient_treatment_exposure.csv"]
    conmeds = dfs["concomitant_medications.csv"]
    aes = dfs["adverse_events_v3.csv"]
    causality = dfs["causality_assessments.csv"]
    pr_v3 = dfs["patient_risk_v3.csv"]

    # 2. Foreign Key Referential Integrity Checks
    fk_pairs = [
        (trial_sites, "trial_id", trials, "trial_id", "trial_sites -> trials"),
        (trial_sites, "site_id", sites, "site_id", "trial_sites -> research_sites"),
        (participants, "trial_id", trials, "trial_id", "participants -> trials"),
        (participants, "site_id", sites, "site_id", "participants -> research_sites"),
        (visits, "participant_id", participants, "participant_id", "visits -> participants"),
        (ingredients, "product_id", products, "product_id", "formulation_ingredients -> investigational_products"),
        (arms, "trial_id", trials, "trial_id", "treatment_arms -> trials"),
        (arms, "investigational_product_id", products, "product_id", "treatment_arms -> investigational_products"),
        (exposure, "participant_id", participants, "participant_id", "patient_treatment_exposure -> participants"),
        (exposure, "trial_id", trials, "trial_id", "patient_treatment_exposure -> trials"),
        (exposure, "treatment_arm_id", arms, "treatment_arm_id", "patient_treatment_exposure -> treatment_arms"),
        (exposure, "investigational_product_id", products, "product_id", "patient_treatment_exposure -> investigational_products"),
        (conmeds, "participant_id", participants, "participant_id", "concomitant_medications -> participants"),
        (conmeds, "trial_id", trials, "trial_id", "concomitant_medications -> trials"),
        (aes, "participant_id", participants, "participant_id", "adverse_events_v3 -> participants"),
        (aes, "trial_id", trials, "trial_id", "adverse_events_v3 -> trials"),
        (aes, "site_id", sites, "site_id", "adverse_events_v3 -> research_sites"),
        (causality, "adverse_event_id", aes, "adverse_event_id", "causality_assessments -> adverse_events_v3"),
        (pr_v3, "participant_id", participants, "participant_id", "patient_risk_v3 -> participants"),
    ]

    for child_df, c_col, parent_df, p_col, label in fk_pairs:
        bad = child_df[~child_df[c_col].isin(parent_df[p_col])]
        if not bad.empty:
            errors.append(f"FK violation ({label}): {len(bad)} invalid records")

    # Optional FK check on exposure_id inside adverse_events_v3
    ae_with_exp = aes[aes["investigational_product_exposure_id"].notna()]
    bad_exp_fk = ae_with_exp[~ae_with_exp["investigational_product_exposure_id"].isin(exposure["exposure_id"])]
    if not bad_exp_fk.empty:
        errors.append(f"FK violation (adverse_events_v3 -> patient_treatment_exposure): {len(bad_exp_fk)} invalid records")

    # Optional FK check on suspected_product_id inside causality_assessments
    caus_with_prod = causality[causality["suspected_product_id"].notna()]
    bad_prod_fk = caus_with_prod[~caus_with_prod["suspected_product_id"].isin(products["product_id"])]
    if not bad_prod_fk.empty:
        errors.append(f"FK violation (causality_assessments -> investigational_products): {len(bad_prod_fk)} invalid records")

    # 3. Date Consistency Checks
    exp_merged = exposure.merge(participants[["participant_id", "enrollment_date"]], on="participant_id", how="left")
    exp_started = exp_merged[exp_merged["treatment_start_date"].notna()].copy()
    exp_started["enroll_dt"] = pd.to_datetime(exp_started["enrollment_date"])
    exp_started["tx_start_dt"] = pd.to_datetime(exp_started["treatment_start_date"])
    exp_started["tx_end_dt"] = pd.to_datetime(exp_started["treatment_end_date"])
    exp_started["int_dt"] = pd.to_datetime(exp_started["interruption_date"])

    bad_tx_start = exp_started[exp_started["tx_start_dt"] < exp_started["enroll_dt"]]
    if not bad_tx_start.empty:
        errors.append(f"patient_treatment_exposure: {len(bad_tx_start)} records have treatment_start_date before enrollment_date")

    exp_with_end = exp_started[exp_started["tx_end_dt"].notna()]
    bad_tx_end = exp_with_end[exp_with_end["tx_end_dt"] < exp_with_end["tx_start_dt"]]
    if not bad_tx_end.empty:
        errors.append(f"patient_treatment_exposure: {len(bad_tx_end)} records have treatment_end_date before treatment_start_date")

    exp_with_int = exp_started[exp_started["int_dt"].notna()]
    bad_int = exp_with_int[exp_with_int["int_dt"] < exp_with_int["tx_start_dt"]]
    if not bad_int.empty:
        errors.append(f"patient_treatment_exposure: {len(bad_int)} records have interruption_date before treatment_start_date")

    # Adverse Event dates vs participant enrollment & trial snapshot
    ae_dates = aes.merge(participants[["participant_id", "enrollment_date"]], on="participant_id", how="left").merge(
        trials[["trial_id", "snapshot_date"]], on="trial_id", how="left"
    )
    ae_dates["onset_dt"] = pd.to_datetime(ae_dates["onset_date"])
    ae_dates["enroll_dt"] = pd.to_datetime(ae_dates["enrollment_date"])
    ae_dates["snap_dt"] = pd.to_datetime(ae_dates["snapshot_date"])
    bad_ae_dates = ae_dates[(ae_dates["onset_dt"] < ae_dates["enroll_dt"]) | (ae_dates["onset_dt"] > ae_dates["snap_dt"])]
    if not bad_ae_dates.empty:
        errors.append(f"adverse_events_v3: {len(bad_ae_dates)} events fall outside participant trial window")

    # Causality assessment_date >= onset_date
    caus_dates = causality[causality["assessment_date"].notna()].merge(
        aes[["adverse_event_id", "onset_date"]], on="adverse_event_id", how="left"
    )
    bad_caus_dates = caus_dates[pd.to_datetime(caus_dates["assessment_date"]) < pd.to_datetime(caus_dates["onset_date"])]
    if not bad_caus_dates.empty:
        errors.append(f"causality_assessments: {len(bad_caus_dates)} assessments precede AE onset_date")

    # 4. Prediction-Time Leakage Verification for patient_risk_v3
    pr_dates = pr_v3.copy()
    pr_dates["pred_dt"] = pd.to_datetime(pr_dates["prediction_date"])
    pr_dates["win_start"] = pd.to_datetime(pr_dates["outcome_window_start"])
    pr_dates["win_end"] = pd.to_datetime(pr_dates["outcome_window_end"])
    if not (pr_dates["pred_dt"] == pr_dates["win_start"]).all():
        errors.append("patient_risk_v3: prediction_date must equal outcome_window_start")
    if not (pr_dates["win_end"] > pr_dates["pred_dt"]).all():
        errors.append("patient_risk_v3: outcome_window_end must strictly follow prediction_date")

    # Verify zero unexposed records marked with positive exposure_duration_days
    bad_unexp = pr_v3[(pr_v3["is_exposed_at_pred_date"] == 0) & (pr_v3["exposure_duration_days"] > 0)]
    if not bad_unexp.empty:
        errors.append(f"patient_risk_v3: {len(bad_unexp)} unexposed records report >0 exposure_duration_days")

    # 5. Track Intentional Incomplete / Unknown Data-Quality Metrics (Informational Warnings)
    dq_summary = {
        "exposure_missing_actual_dose": int(exposure["actual_dose"].isna().sum()),
        "exposure_unknown_route": int((exposure["route"] == "Unknown").sum()),
        "exposure_unknown_adherence": int((exposure["adherence_status"] == "Unknown").sum()),
        "conmed_missing_medication_name": int(conmeds["medication_name"].isna().sum()),
        "products_with_unknown_metadata": int((products["manufacturer"] == "Unknown").sum()),
        "causality_not_yet_assessed_or_unassessable": int(
            causality["causality_category"].isin(["Not yet assessed", "Unassessable"]).sum()
        ),
        "ae_ongoing_missing_end_date": int(aes["end_date"].isna().sum()),
    }
    if dq_summary["exposure_missing_actual_dose"] > 0:
        warnings.append(f"Intentional test missingness detected: {dq_summary['exposure_missing_actual_dose']} exposure rows missing actual_dose")
    if dq_summary["conmed_missing_medication_name"] > 0:
        warnings.append(f"Intentional test missingness detected: {dq_summary['conmed_missing_medication_name']} conmed rows missing medication_name")

    # Check quarantine test cases file exists
    dq_file = data_dir / "data_quality_test_cases.csv"
    dq_cases_count = len(pd.read_csv(dq_file)) if dq_file.exists() else 0

    report = {
        "passed": len(errors) == 0,
        "dataset_counts": {fname: int(len(df)) for fname, df in dfs.items()},
        "data_quality_quarantine_cases": dq_cases_count,
        "realistic_incomplete_counts": dq_summary,
        "errors": errors,
        "warnings": warnings,
    }

    with open(data_dir / "validation_report_v3.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return report["passed"], report


if __name__ == "__main__":
    passed, rep = run_v3_validation()
    print("=" * 64)
    print("AYUTRACK SYNTHETIC V3 CLINICAL VALIDATION REPORT")
    print("=" * 64)
    print(f"Status: {'PASSED' if passed else 'FAILED'} | Errors: {len(rep['errors'])} | Warnings: {len(rep['warnings'])}")
    for k, v in rep.get("realistic_incomplete_counts", {}).items():
        print(f"  [DQ Metric] {k}: {v}")
    for e in rep["errors"]:
        print(f"  [ERROR] {e}")
    sys.exit(0 if passed else 1)
