"""Seed the central `ayutrack` MySQL 8 database from synthetic v3 CSV datasets.

Usage (after Spring Boot Flyway migrations have created the tables):
    python scripts/seed_mysql_from_csv.py --limit-participants 500
"""

import argparse
import os
from pathlib import Path
import sys
from dotenv import load_dotenv
import mysql.connector
import pandas as pd

REPO_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(REPO_ROOT / ".env")

SYNTH_V3_DIR = REPO_ROOT / "ai_engine" / "data" / "synthetic_v3"


def get_mysql_connection():
    return mysql.connector.connect(
        host=os.getenv("MYSQL_HOST", "localhost"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        database=os.getenv("MYSQL_DATABASE", "ayutrack"),
        user=os.getenv("MYSQL_USERNAME", "ayutrack_user"),
        password=os.getenv("MYSQL_PASSWORD", ""),
    )


def clean_str(val, default=None):
    if pd.isna(val):
        return default
    s = str(val).strip()
    return s if s else default


def clean_date(val):
    if pd.isna(val):
        return None
    s = str(val).strip()
    return s[:10] if s else None


def clean_float(val):
    if pd.isna(val):
        return None
    return float(val)


def clean_int(val, default=0):
    if pd.isna(val):
        return default
    return int(float(val))


def map_trial_status(row):
    if clean_int(row.get("trial_delay"), 0) == 1:
        return "ACTIVE"
    return "RECRUITING"


def map_participant_status(val):
    s = (clean_str(val, "enrolled") or "enrolled").upper()
    mapping = {
        "ENROLLED": "ENROLLED",
        "COMPLETED": "COMPLETED",
        "WITHDRAWN": "WITHDRAWN",
        "SCREEN_FAILED": "SCREEN_FAILED",
        "ACTIVE": "ACTIVE",
        "SCREENED": "SCREENED",
    }
    return mapping.get(s, "ENROLLED")


def map_visit_status(val):
    s = (clean_str(val, "scheduled") or "scheduled").upper()
    mapping = {
        "COMPLETED": "COMPLETED",
        "OVERDUE": "OVERDUE",
        "SCHEDULED": "SCHEDULED",
        "MISSED": "MISSED",
        "CANCELLED": "CANCELLED",
    }
    return mapping.get(s, "SCHEDULED")


def map_severity(val):
    s = (clean_str(val, "Mild") or "Mild").upper()
    if s in ("MILD", "MODERATE", "SEVERE"):
        return s
    return "MODERATE"


def map_exposure_status(val):
    s = (clean_str(val, "Ongoing") or "Ongoing").upper()
    if s in ("ONGOING", "COMPLETED", "INTERRUPTED", "DISCONTINUED", "UNEXPOSED"):
        return s
    return "ONGOING"


def seed_database(limit_participants: int, limit_trials: int) -> None:
    if not SYNTH_V3_DIR.exists():
        raise FileNotFoundError(f"Synthetic v3 directory not found: {SYNTH_V3_DIR}")

    conn = get_mysql_connection()
    conn.autocommit = False
    cur = conn.cursor()

    try:
        # 1. Research Sites
        sites_df = pd.read_csv(SYNTH_V3_DIR / "research_sites.csv", low_memory=False)
        for _, r in sites_df.iterrows():
            cur.execute(
                """
                INSERT INTO research_sites (site_code, site_name, tier, quality_score, active_investigators, country, site_status)
                VALUES (%s, %s, %s, %s, %s, 'India', 'ACTIVE')
                ON DUPLICATE KEY UPDATE site_name = VALUES(site_name), quality_score = VALUES(quality_score)
                """,
                (
                    clean_str(r["site_id"]),
                    clean_str(r["site_name"]),
                    clean_str(r.get("tier"), "Tier-1"),
                    clean_float(r.get("quality")) or 0.85,
                    clean_int(r.get("active_investigators"), 1),
                ),
            )
        conn.commit()
        cur.execute("SELECT site_code, id FROM research_sites")
        site_id_map = {code: pk for code, pk in cur.fetchall()}
        print(f"[SEED] Research sites: {len(site_id_map)}")

        # 2. Clinical Trials
        trials_df = pd.read_csv(SYNTH_V3_DIR / "trials.csv", nrows=limit_trials, low_memory=False)
        for _, r in trials_df.iterrows():
            t_code = clean_str(r["trial_id"])
            cur.execute(
                """
                INSERT INTO clinical_trials (
                    trial_code, trial_title, phase, study_type, therapeutic_area, protocol_number, sponsor,
                    start_date, snapshot_date, planned_participants, enrolled_participants, recruitment_rate,
                    number_of_sites, mean_site_activation_delay, protocol_deviations, total_visits,
                    completed_visits, overdue_visits, visit_completion_rate, status, is_synthetic, deleted
                )
                VALUES (%s, %s, %s, 'Interventional', %s, %s, 'AIIA Synthetic Research Council',
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, FALSE)
                ON DUPLICATE KEY UPDATE trial_title = VALUES(trial_title), enrolled_participants = VALUES(enrolled_participants)
                """,
                (
                    t_code,
                    clean_str(r["trial_title"]),
                    clean_str(r["phase"]),
                    clean_str(r.get("therapeutic_area")),
                    f"PROTO-{t_code}",
                    clean_date(r["trial_start_date"]),
                    clean_date(r.get("snapshot_date")),
                    clean_int(r.get("planned_participants")),
                    clean_int(r.get("enrolled_participants")),
                    clean_float(r.get("recruitment_rate")) or 0.0,
                    clean_int(r.get("number_of_sites")),
                    clean_float(r.get("mean_site_activation_delay")) or 0.0,
                    clean_int(r.get("protocol_deviations")),
                    clean_int(r.get("total_visits")),
                    clean_int(r.get("completed_visits")),
                    clean_int(r.get("overdue_visits")),
                    clean_float(r.get("visit_completion_rate")) or 0.0,
                    map_trial_status(r),
                ),
            )
        conn.commit()
        cur.execute("SELECT trial_code, id FROM clinical_trials")
        trial_id_map = {code: pk for code, pk in cur.fetchall()}
        print(f"[SEED] Clinical trials: {len(trial_id_map)}")

        # 3. Trial Sites
        ts_df = pd.read_csv(SYNTH_V3_DIR / "trial_sites.csv", low_memory=False)
        ts_df = ts_df[ts_df["trial_id"].isin(trial_id_map.keys())]
        for _, r in ts_df.iterrows():
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            s_pk = site_id_map.get(clean_str(r["site_id"]))
            if not t_pk or not s_pk:
                continue
            cur.execute(
                """
                INSERT INTO trial_sites (
                    trial_id, site_id, planned_participants, enrolled_participants,
                    site_quality, activation_delay_days, protocol_deviations, site_status
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'ACTIVE')
                ON DUPLICATE KEY UPDATE enrolled_participants = VALUES(enrolled_participants)
                """,
                (
                    t_pk,
                    s_pk,
                    clean_int(r.get("planned_participants")),
                    clean_int(r.get("enrolled_participants")),
                    clean_float(r.get("site_quality")) or 0.85,
                    clean_int(r.get("activation_delay_days")),
                    clean_int(r.get("protocol_deviations")),
                ),
            )
        conn.commit()

        # 4. Investigational Products & Formulation Ingredients
        prod_df = pd.read_csv(SYNTH_V3_DIR / "investigational_products.csv", low_memory=False)
        for _, r in prod_df.iterrows():
            cur.execute(
                """
                INSERT INTO investigational_products (
                    product_code, product_name, formulation, formulation_type, product_type,
                    product_category, composition_summary, manufacturer, batch_number, description, product_status, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'ACTIVE', TRUE)
                ON DUPLICATE KEY UPDATE product_name = VALUES(product_name)
                """,
                (
                    clean_str(r["product_id"]),
                    clean_str(r["product_name"]),
                    clean_str(r.get("formulation_name")),
                    clean_str(r.get("formulation_type")),
                    clean_str(r.get("product_category"), "Ayurvedic"),
                    clean_str(r.get("product_category"), "Classical_Ayurvedic"),
                    clean_str(r.get("composition_summary")),
                    clean_str(r.get("manufacturer")),
                    clean_str(r.get("product_batch_number")),
                    clean_str(r.get("product_description")),
                ),
            )
        conn.commit()
        cur.execute("SELECT product_code, id FROM investigational_products")
        product_id_map = {code: pk for code, pk in cur.fetchall()}

        ing_df = pd.read_csv(SYNTH_V3_DIR / "formulation_ingredients.csv", low_memory=False)
        for _, r in ing_df.iterrows():
            p_pk = product_id_map.get(clean_str(r["product_id"]))
            if not p_pk:
                continue
            cur.execute(
                """
                INSERT INTO formulation_ingredients (
                    ingredient_code, product_id, ingredient_name, botanical_or_chemical_name,
                    part_used, ingredient_quantity, quantity_unit, is_active_constituent, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON DUPLICATE KEY UPDATE ingredient_name = VALUES(ingredient_name)
                """,
                (
                    clean_str(r["ingredient_record_id"]),
                    p_pk,
                    clean_str(r["ingredient_name"]),
                    clean_str(r.get("botanical_or_chemical_name")),
                    clean_str(r.get("part_used")),
                    clean_float(r.get("ingredient_quantity")),
                    clean_str(r.get("quantity_unit")),
                    bool(r.get("is_active_constituent", True)),
                ),
            )
        conn.commit()

        # 5. Treatment Arms
        arms_df = pd.read_csv(SYNTH_V3_DIR / "treatment_arms.csv", low_memory=False)
        arms_df = arms_df[arms_df["trial_id"].isin(trial_id_map.keys())]
        for _, r in arms_df.iterrows():
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            p_pk = product_id_map.get(clean_str(r["investigational_product_id"]))
            if not t_pk or not p_pk:
                continue
            cur.execute(
                """
                INSERT INTO treatment_arms (
                    arm_code, trial_id, arm_name, intervention_type, product_id,
                    planned_dose, dose_unit, administration_route, frequency, planned_duration_days,
                    is_control_or_comparator, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON DUPLICATE KEY UPDATE arm_name = VALUES(arm_name)
                """,
                (
                    clean_str(r["treatment_arm_id"]),
                    t_pk,
                    clean_str(r["arm_name"]),
                    clean_str(r["intervention_type"]),
                    p_pk,
                    clean_float(r.get("planned_dose")),
                    clean_str(r.get("dose_unit")),
                    clean_str(r.get("administration_route")),
                    clean_str(r.get("frequency")),
                    clean_int(r.get("planned_duration_days")),
                    bool(r.get("control_or_comparator_indicator", False)),
                ),
            )
        conn.commit()
        cur.execute("SELECT arm_code, id FROM treatment_arms")
        arm_id_map = {code: pk for code, pk in cur.fetchall()}

        # 6. Participants
        part_df = pd.read_csv(SYNTH_V3_DIR / "participants.csv", low_memory=False)
        part_df = part_df[part_df["trial_id"].isin(trial_id_map.keys())].head(limit_participants)
        for _, r in part_df.iterrows():
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            s_pk = site_id_map.get(clean_str(r["site_id"]))
            if not t_pk or not s_pk:
                continue
            cur.execute(
                """
                INSERT INTO participants (
                    participant_code, trial_id, site_id, enrollment_date, enrollment_status,
                    age, medical_history_score, current_medication_risk, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON DUPLICATE KEY UPDATE enrollment_status = VALUES(enrollment_status)
                """,
                (
                    clean_str(r["participant_id"]),
                    t_pk,
                    s_pk,
                    clean_date(r.get("enrollment_date")),
                    map_participant_status(r.get("participant_status")),
                    clean_int(r.get("age"), 30),
                    clean_int(r.get("medical_history_score"), 0),
                    clean_int(r.get("current_medication_risk"), 0),
                ),
            )
        conn.commit()
        cur.execute("SELECT participant_code, id FROM participants")
        part_id_map = {code: pk for code, pk in cur.fetchall()}
        print(f"[SEED] Participants: {len(part_id_map)}")

        # 7. Treatment Exposures
        exp_df = pd.read_csv(SYNTH_V3_DIR / "patient_treatment_exposure.csv", low_memory=False)
        exp_df = exp_df[exp_df["participant_id"].isin(part_id_map.keys())]
        for _, r in exp_df.iterrows():
            p_pk = part_id_map.get(clean_str(r["participant_id"]))
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            prod_pk = product_id_map.get(clean_str(r["investigational_product_id"]))
            arm_pk = arm_id_map.get(clean_str(r.get("treatment_arm_id")))
            start_dt = clean_date(r.get("treatment_start_date"))
            if not p_pk or not t_pk or not prod_pk or not start_dt:
                continue
            dose_mod = clean_str(r.get("dose_modification"), "None")
            int_dt = clean_date(r.get("interruption_date"))
            cur.execute(
                """
                INSERT INTO treatment_exposures (
                    exposure_code, participant_id, trial_id, treatment_arm_id, product_id,
                    dose, dose_unit, route, frequency, start_date, end_date, interruption_date,
                    dose_modification, prior_dose_modification, prior_treatment_interruption,
                    adherence_status, exposure_status, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE)
                ON DUPLICATE KEY UPDATE exposure_status = VALUES(exposure_status)
                """,
                (
                    clean_str(r["exposure_id"]),
                    p_pk,
                    t_pk,
                    arm_pk,
                    prod_pk,
                    clean_float(r.get("actual_dose")),
                    clean_str(r.get("dose_unit")),
                    clean_str(r.get("route")),
                    clean_str(r.get("frequency")),
                    start_dt,
                    clean_date(r.get("treatment_end_date")),
                    int_dt,
                    dose_mod,
                    dose_mod != "None",
                    int_dt is not None,
                    clean_str(r.get("adherence_status"), "High"),
                    map_exposure_status(r.get("exposure_status")),
                ),
            )
        conn.commit()
        print(f"[SEED] Treatment exposures: {len(exp_df)}")

        # 8. Visits
        vis_df = pd.read_csv(SYNTH_V3_DIR / "visits.csv", low_memory=False)
        vis_df = vis_df[vis_df["participant_id"].isin(part_id_map.keys())]
        for _, r in vis_df.iterrows():
            p_pk = part_id_map.get(clean_str(r["participant_id"]))
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            s_pk = site_id_map.get(clean_str(r["site_id"]))
            sched_dt = clean_date(r.get("planned_visit_date"))
            if not p_pk or not t_pk or not s_pk or not sched_dt:
                continue
            cur.execute(
                """
                INSERT INTO visits (
                    visit_code, participant_id, trial_id, site_id, visit_number,
                    visit_type, scheduled_date, actual_date, visit_status, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, 'FOLLOW_UP', %s, %s, %s, TRUE)
                ON DUPLICATE KEY UPDATE visit_status = VALUES(visit_status)
                """,
                (
                    clean_str(r["visit_id"]),
                    p_pk,
                    t_pk,
                    s_pk,
                    clean_int(r.get("visit_number"), 1),
                    sched_dt,
                    clean_date(r.get("actual_visit_date")),
                    map_visit_status(r.get("visit_status")),
                ),
            )
        conn.commit()
        print(f"[SEED] Visits: {len(vis_df)}")

        # 9. Adverse Events & Causality Assessments
        ae_df = pd.read_csv(SYNTH_V3_DIR / "adverse_events_v3.csv", low_memory=False)
        ae_df = ae_df[ae_df["participant_id"].isin(part_id_map.keys())]
        for _, r in ae_df.iterrows():
            p_pk = part_id_map.get(clean_str(r["participant_id"]))
            t_pk = trial_id_map.get(clean_str(r["trial_id"]))
            s_pk = site_id_map.get(clean_str(r["site_id"]))
            ev_dt = clean_date(r.get("onset_date"))
            if not p_pk or not t_pk or not s_pk or not ev_dt:
                continue
            cur.execute(
                """
                INSERT INTO adverse_events (
                    event_code, participant_id, trial_id, site_id, event_term, event_description,
                    event_date, end_date, severity, seriousness, is_serious, expectedness, outcome,
                    action_taken, treatment_interruption, hospitalization_indicator,
                    reporting_date, reporting_deadline, reporting_status, event_status, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'OPEN', TRUE)
                ON DUPLICATE KEY UPDATE reporting_status = VALUES(reporting_status)
                """,
                (
                    clean_str(r["adverse_event_id"]),
                    p_pk,
                    t_pk,
                    s_pk,
                    clean_str(r.get("event_term"), "Adverse Event"),
                    clean_str(r.get("event_description"), "Synthetic clinical event"),
                    ev_dt,
                    clean_date(r.get("end_date")),
                    map_severity(r.get("severity")),
                    clean_str(r.get("seriousness"), "NON_SERIOUS"),
                    bool(r.get("is_serious", False)),
                    clean_str(r.get("expectedness"), "Expected"),
                    clean_str(r.get("outcome"), "RECOVERING"),
                    clean_str(r.get("action_taken"), "None"),
                    bool(r.get("treatment_interruption", False)),
                    bool(r.get("hospitalization_indicator", False)),
                    clean_date(r.get("reporting_date")),
                    clean_date(r.get("reporting_deadline")),
                    clean_str(r.get("reporting_status"), "Pending Review"),
                ),
            )
        conn.commit()
        cur.execute("SELECT event_code, id FROM adverse_events")
        ae_id_map = {code: pk for code, pk in cur.fetchall()}
        print(f"[SEED] Adverse events: {len(ae_id_map)}")

        caus_df = pd.read_csv(SYNTH_V3_DIR / "causality_assessments.csv", low_memory=False)
        caus_df = caus_df[caus_df["adverse_event_id"].isin(ae_id_map.keys())]
        for _, r in caus_df.iterrows():
            ae_pk = ae_id_map.get(clean_str(r["adverse_event_id"]))
            prod_pk = product_id_map.get(clean_str(r.get("suspected_product_id")))
            assess_dt = clean_date(r.get("assessment_date")) or "2026-07-01"
            if not ae_pk:
                continue
            cur.execute(
                """
                INSERT INTO causality_assessments (
                    assessment_code, adverse_event_id, assessed_by_role, suspected_product_id,
                    assessment_date, assessment_method, assessment_outcome, assessment_status,
                    assessment_notes, is_simulated_causality, is_synthetic
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, TRUE, TRUE)
                ON DUPLICATE KEY UPDATE assessment_outcome = VALUES(assessment_outcome)
                """,
                (
                    clean_str(r["assessment_id"]),
                    ae_pk,
                    clean_str(r.get("assessed_by_role"), "Principal_Investigator"),
                    prod_pk,
                    assess_dt,
                    clean_str(r.get("assessment_method"), "WHO-UMC"),
                    clean_str(r.get("causality_category"), "Unassessable"),
                    clean_str(r.get("assessment_status"), "Simulated_Draft"),
                    clean_str(r.get("causality_rationale")),
                ),
            )
        conn.commit()
        print(f"[SEED] Causality assessments: {len(caus_df)}")
        print("[SEED] Completed MySQL seeding successfully.")
    finally:
        cur.close()
        conn.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed MySQL ayutrack database from synthetic_v3 CSVs")
    parser.add_argument("--limit-trials", type=int, default=20, help="Number of trials to import (default 20)")
    parser.add_argument("--limit-participants", type=int, default=500, help="Max participants to import (default 500)")
    args = parser.parse_args()
    seed_database(limit_participants=args.limit_participants, limit_trials=args.limit_trials)
