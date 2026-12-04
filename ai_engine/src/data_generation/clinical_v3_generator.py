"""AyuTrack / AIIA CTMS - Synthetic Clinical Data Generator v3.0.

Extends the v2.1 multi-site synthetic dataset (`ai_engine/data/synthetic/`) without
overwriting v1 or v2.1 data. Generates linked synthetic records in `ai_engine/data/synthetic_v3/` for:
1. Investigational Products (including synthetic Ayurveda formulations & Unknown entries)
2. Formulation Ingredients (multi-ingredient support)
3. Treatment Arms & Interventions
4. Patient Treatment Exposure (actual dose, route, frequency, duration, interruptions, modifications)
5. Concomitant Medications
6. Enhanced Adverse Events (structured clinical safety fields + exposure linkage)
7. Separate Simulated Causality Assessments (WHO-UMC / Naranjo / Pending)
8. Temporally Strict Patient Future SAE Risk Dataset (`patient_risk_v3.csv`)
9. Intentional Realistic Data-Quality Issues (for validation testing)

DISCLAIMER: All records, product names, formulations, and causality labels are
strictly synthetic and fictional for CTMS technical prototyping and expert review.
"""

from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd

from ai_engine.config.settings import DATA_DIR, SYNTHETIC_DATA_DIR


GENERATOR_VERSION = "3.0.0"
RANDOM_SEED = 42
DATA_SOURCE = "AyuTrack Synthetic Clinical Engine v3.0"
SYNTHETIC_V3_DIR = DATA_DIR / "synthetic_v3"
SYNTHETIC_V3_DIR.mkdir(parents=True, exist_ok=True)


# Fictional synthetic investigational products (NO real proprietary clinical formulas or recommendations)
SYNTHETIC_PRODUCTS: List[Dict[str, Any]] = [
    {
        "product_id": "PROD_001",
        "product_name": "AYU-SYNTH-MET-01",
        "formulation_name": "Synthetic Polyherbal Glyco-Support Churna",
        "formulation_type": "Churna",
        "composition_summary": "Fictional Botanical Blend A (500 mg) + Fictional Root Extract B (250 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit A",
        "product_batch_number": "BATCH-SYN-2026-01A",
        "product_category": "Classical_Ayurvedic",
        "product_description": "Fictional polyherbal powder formulation for prototype metabolic trial testing.",
        "area": "Metabolic Disorders",
        "base_risk_shift": 0.015,
        "ingredients": [
            ("Fictional Botanical Powder A", "Botanica synth-a", "Rhizome", 500.0, "mg", True),
            ("Fictional Root Extract B", "Radix synth-b", "Root", 250.0, "mg", True),
            ("Excipients QS", "Inert binder", "N/A", 50.0, "mg", False),
        ],
    },
    {
        "product_id": "PROD_002",
        "product_name": "AYU-SYNTH-RESP-02",
        "formulation_name": "Synthetic Standardized Decoction Kwatha",
        "formulation_type": "Kwatha",
        "composition_summary": "Fictional Leaf Extract C (300 mg) + Fictional Bark Extract D (150 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit A",
        "product_batch_number": "BATCH-SYN-2026-02B",
        "product_category": "Standardized_Herbal_Extract",
        "product_description": "Fictional liquid decoction formulation for prototype respiratory trial testing.",
        "area": "Respiratory Health",
        "base_risk_shift": 0.010,
        "ingredients": [
            ("Fictional Leaf Extract C", "Folium synth-c", "Leaf", 300.0, "mg", True),
            ("Fictional Bark Extract D", "Cortex synth-d", "Bark", 150.0, "mg", True),
        ],
    },
    {
        "product_id": "PROD_003",
        "product_name": "AYU-SYNTH-ONC-03",
        "formulation_name": "Synthetic Adjuvant Rasayana Vati",
        "formulation_type": "Vati",
        "composition_summary": "Fictional Mineral-Herbal Complex E (200 mg) + Fictional Adaptogen F (300 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit B",
        "product_batch_number": "BATCH-SYN-2026-03C",
        "product_category": "Herbo_Mineral",
        "product_description": "Fictional tablet formulation for prototype integrative supportive care testing.",
        "area": "Integrative Oncology",
        "base_risk_shift": 0.035,
        "ingredients": [
            ("Fictional Mineral-Herbal Complex E", "Complex synth-e", "Processed Mineral", 200.0, "mg", True),
            ("Fictional Adaptogen Extract F", "Herba synth-f", "Whole Plant", 300.0, "mg", True),
        ],
    },
    {
        "product_id": "PROD_004",
        "product_name": "AYU-SYNTH-ORTH-04",
        "formulation_name": "Synthetic Joint-Relief Guggulu Capsule",
        "formulation_type": "Capsule",
        "composition_summary": "Fictional Resin Extract G (400 mg) + Fictional Fruit Extract H (100 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit B",
        "product_batch_number": "BATCH-SYN-2026-04D",
        "product_category": "Standardized_Herbal_Extract",
        "product_description": "Fictional encapsulated formulation for prototype musculoskeletal trial testing.",
        "area": "Musculoskeletal",
        "base_risk_shift": 0.020,
        "ingredients": [
            ("Fictional Oleoresin Extract G", "Resina synth-g", "Exudate", 400.0, "mg", True),
            ("Fictional Fruit Extract H", "Fructus synth-h", "Fruit", 100.0, "mg", True),
        ],
    },
    {
        "product_id": "PROD_005",
        "product_name": "AYU-SYNTH-IMM-05",
        "formulation_name": "Synthetic Immuno-Rasayana Avaleha",
        "formulation_type": "Avaleha",
        "composition_summary": "Fictional Berry Pulp I (1000 mg) + Fictional Spice Blend J (150 mg) + Base K",
        "manufacturer": "Synthetic Research Pharmacy Unit C",
        "product_batch_number": "BATCH-SYN-2026-05E",
        "product_category": "Classical_Ayurvedic",
        "product_description": "Fictional semi-solid herbal confection for prototype immunology trial testing.",
        "area": "Immunology",
        "base_risk_shift": 0.008,
        "ingredients": [
            ("Fictional Berry Pulp I", "Bacca synth-i", "Fruit Pulp", 1000.0, "mg", True),
            ("Fictional Spice Blend J", "Aroma synth-j", "Seed/Bark", 150.0, "mg", True),
            ("Jaggery/Ghee Simulant Base K", "Base synth-k", "Carrier", None, "Unknown", False),
        ],
    },
    {
        "product_id": "PROD_006",
        "product_name": "AYU-SYNTH-GAST-06",
        "formulation_name": "Synthetic Digestive Ghrita Formulation",
        "formulation_type": "Ghrita",
        "composition_summary": "Fictional Clarified Lipid Base + Unknown minor botanical fraction",
        "manufacturer": "Synthetic Research Pharmacy Unit C",
        "product_batch_number": "BATCH-SYN-2026-06F",
        "product_category": "Classical_Ayurvedic",
        "product_description": "Fictional medicated lipid formulation with partially unspecified minor constituents.",
        "area": "Gastroenterology",
        "base_risk_shift": 0.012,
        "ingredients": [
            ("Fictional Bitter Herb L", "Herba synth-l", "Root", 250.0, "mg", True),
            ("Clarified Lipid Carrier", "Lipid synth-m", "Base", 5.0, "mL", False),
        ],
    },
    {
        "product_id": "PROD_007",
        "product_name": "AYU-SYNTH-CARD-07",
        "formulation_name": "Synthetic Cardio-Lipid Herbomineral Vati",
        "formulation_type": "Vati",
        "composition_summary": "Fictional Bark Extract N (350 mg) + Fictional Bhasma Simulant O (50 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit A",
        "product_batch_number": "BATCH-SYN-2026-07G",
        "product_category": "Herbo_Mineral",
        "product_description": "Fictional herbomineral tablet for prototype cardiovascular testing.",
        "area": "Cardiovascular Health",
        "base_risk_shift": 0.028,
        "ingredients": [
            ("Fictional Bark Extract N", "Cortex synth-n", "Bark", 350.0, "mg", True),
            ("Fictional Bhasma Simulant O", "Mineral synth-o", "Calcined Mineral", 50.0, "mg", True),
        ],
    },
    {
        "product_id": "PROD_008",
        "product_name": "AYU-SYNTH-NEUR-08",
        "formulation_name": "Synthetic Medhya Cognitive Capsule",
        "formulation_type": "Capsule",
        "composition_summary": "Not provided (blinded prototype formulation)",
        "manufacturer": "Unknown",
        "product_batch_number": "BATCH-SYN-2026-08H",
        "product_category": "Standardized_Herbal_Extract",
        "product_description": "Fictional neuro-cognitive formulation with intentionally incomplete metadata.",
        "area": "Neuropsychiatry",
        "base_risk_shift": 0.015,
        "ingredients": [
            ("Fictional Whole-Plant Extract P", "Herba synth-p", "Whole Plant", 300.0, "mg", True),
            ("Blinded Constituent Q", "Unknown", "Unknown", None, "Unknown", True),
        ],
    },
    {
        "product_id": "PROD_COMP_09",
        "product_name": "SYNTH-STD-COMP-09",
        "formulation_name": "Synthetic Standard Comparator Tablet",
        "formulation_type": "Tablet",
        "composition_summary": "Fictional Active Comparator Reference (500 mg)",
        "manufacturer": "Synthetic Comparator Supplier",
        "product_batch_number": "BATCH-COMP-2026-09",
        "product_category": "Comparator",
        "product_description": "Fictional active comparator for multi-arm CTMS prototype modeling.",
        "area": "General",
        "base_risk_shift": 0.018,
        "ingredients": [
            ("Synthetic Comparator Compound", "Comp synth-ref", "Active", 500.0, "mg", True),
        ],
    },
    {
        "product_id": "PROD_PLAC_10",
        "product_name": "SYNTH-PLACEBO-10",
        "formulation_name": "Matched Inert Placebo Capsule",
        "formulation_type": "Placebo",
        "composition_summary": "Inert cellulose/starch placebo vehicle (500 mg)",
        "manufacturer": "Synthetic Research Pharmacy Unit A",
        "product_batch_number": "BATCH-PLAC-2026-10",
        "product_category": "Placebo",
        "product_description": "Matched inert placebo control for randomized double-blind prototype trials.",
        "area": "General",
        "base_risk_shift": 0.0,
        "ingredients": [
            ("Inert Starch/Cellulose Vehicle", "Vehicle", "Excipient", 500.0, "mg", False),
        ],
    },
]

AREA_TO_PRODUCT_ID = {
    p["area"]: p["product_id"] for p in SYNTHETIC_PRODUCTS if p["area"] != "General"
}

CONMED_POOL = [
    ("Synthetic Antihypertensive A", "Tablet", "5 mg", "OD", "Oral", "Hypertension"),
    ("Synthetic Oral Hypoglycemic B", "Tablet", "500 mg", "BID", "Oral", "Glycemic Control"),
    ("Synthetic PPI Gastroprotectant C", "Capsule", "20 mg", "OD", "Oral", "Gastritis"),
    ("Synthetic Analgesic D", "Tablet", "400 mg", "PRN", "Oral", "Pain"),
    ("Synthetic Lipid Lowering E", "Tablet", "10 mg", "OD", "Oral", "Dyslipidemia"),
    ("Unknown Herbal Supplement", "Unknown", "Unknown", "Unknown", "Oral", "Self-Reported"),
]

AE_DETAILS_MAP = {
    "Nausea": ("Mild-to-moderate post-dose gastric nausea", "GI", "Expected"),
    "Headache": ("Episodic tension-type headache reported by participant", "Neurological", "Expected"),
    "Dizziness": ("Transient orthostatic dizziness following morning dose", "Neurological", "Unexpected"),
    "Fatigue": ("Generalized daytime tiredness lasting >48 hours", "Constitutional", "Expected"),
    "Digestive_Disorder": ("Abdominal bloating, altered bowel habit, or dyspepsia", "GI", "Expected"),
    "Skin_Reaction": ("Maculopapular rash or pruritus on extremities", "Dermatological", "Unexpected"),
    "Joint_Stiffness": ("Morning arthralgia or peri-articular stiffness", "Musculoskeletal", "Unexpected"),
}


def generate_v3_clinical_datasets(
    source_dir: Path = SYNTHETIC_DATA_DIR,
    output_dir: Path = SYNTHETIC_V3_DIR,
    seed: int = RANDOM_SEED
) -> Dict[str, pd.DataFrame]:
    """Generate complete linked synthetic_v3 clinical, exposure, AE, and causality datasets."""
    rng = np.random.default_rng(seed)
    gen_time = datetime.now(timezone.utc).isoformat()
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"[v3 Generator] Reading base v2.1 multi-site entities from {source_dir}...")
    trials_df = pd.read_csv(source_dir / "trials.csv", low_memory=False)
    research_sites_df = pd.read_csv(source_dir / "research_sites.csv", low_memory=False)
    trial_sites_df = pd.read_csv(source_dir / "trial_sites.csv", low_memory=False)
    participants_df = pd.read_csv(source_dir / "participants.csv", low_memory=False)
    visits_df = pd.read_csv(source_dir / "visits.csv", low_memory=False)

    # 1. Investigational Products & Formulation Ingredients
    products_rows: List[Dict[str, Any]] = []
    ingredients_rows: List[Dict[str, Any]] = []
    product_risk_map: Dict[str, float] = {}
    product_meta_map: Dict[str, Dict[str, Any]] = {}

    for p in SYNTHETIC_PRODUCTS:
        product_risk_map[p["product_id"]] = p["base_risk_shift"]
        product_meta_map[p["product_id"]] = p
        products_rows.append({
            "product_id": p["product_id"],
            "product_name": p["product_name"],
            "formulation_name": p["formulation_name"],
            "formulation_type": p["formulation_type"],
            "composition_summary": p["composition_summary"],
            "manufacturer": p["manufacturer"],
            "product_batch_number": p["product_batch_number"],
            "product_category": p["product_category"],
            "product_description": p["product_description"],
            "is_synthetic": True,
        })
        for idx, (ing_name, bot_name, part, qty, unit, is_act) in enumerate(p["ingredients"], start=1):
            ingredients_rows.append({
                "ingredient_record_id": f"ING_{p['product_id']}_{idx:02d}",
                "product_id": p["product_id"],
                "ingredient_name": ing_name,
                "botanical_or_chemical_name": bot_name,
                "part_used": part,
                "ingredient_quantity": qty,
                "quantity_unit": unit,
                "is_active_constituent": is_act,
                "is_synthetic": True,
            })

    products_df = pd.DataFrame(products_rows)
    ingredients_df = pd.DataFrame(ingredients_rows)

    # 2. Treatment Arms per Trial
    arm_rows: List[Dict[str, Any]] = []
    trial_arms_lookup: Dict[str, List[Dict[str, Any]]] = {}
    trial_dates_lookup: Dict[str, Tuple[pd.Timestamp, pd.Timestamp]] = {}

    for _, t in trials_df.iterrows():
        tid = t["trial_id"]
        t_start = pd.Timestamp(t["trial_start_date"])
        t_snap = pd.Timestamp(t["snapshot_date"])
        trial_dates_lookup[tid] = (t_start, t_snap)

        prod_id = AREA_TO_PRODUCT_ID.get(t["therapeutic_area"], "PROD_001")
        prod_meta = product_meta_map[prod_id]
        route = "Oral" if prod_meta["formulation_type"] != "Kwatha" else "Oral_Decoction"
        base_dose = 500.0 if prod_meta["formulation_type"] in ["Churna", "Vati", "Capsule", "Avaleha"] else 30.0
        dose_unit = "mg" if base_dose >= 100 else "mL"

        arms_for_trial = [
            {
                "treatment_arm_id": f"ARM_{tid}_EXP",
                "trial_id": tid,
                "arm_name": f"Investigational Arm ({prod_meta['product_name']})",
                "intervention_type": "Investigational_Product",
                "investigational_product_id": prod_id,
                "planned_dose": base_dose,
                "dose_unit": dose_unit,
                "administration_route": route,
                "frequency": "BID",
                "planned_duration_days": 120,
                "control_or_comparator_indicator": False,
                "is_synthetic": True,
            },
            {
                "treatment_arm_id": f"ARM_{tid}_CTRL",
                "trial_id": tid,
                "arm_name": "Control Arm (Matched Placebo)" if t["phase"] == "Phase II" else "Control Arm (Active Comparator)",
                "intervention_type": "Placebo" if t["phase"] == "Phase II" else "Active_Comparator",
                "investigational_product_id": "PROD_PLAC_10" if t["phase"] == "Phase II" else "PROD_COMP_09",
                "planned_dose": 500.0,
                "dose_unit": "mg",
                "administration_route": "Oral",
                "frequency": "BID",
                "planned_duration_days": 120,
                "control_or_comparator_indicator": True,
                "is_synthetic": True,
            },
        ]
        arm_rows.extend(arms_for_trial)
        trial_arms_lookup[tid] = arms_for_trial

    treatment_arms_df = pd.DataFrame(arm_rows)

    # 3. Patient Treatment Exposure & Concomitant Medications
    print("[v3 Generator] Generating patient treatment exposures and concomitant medications...")
    exposure_rows: List[Dict[str, Any]] = []
    conmed_rows: List[Dict[str, Any]] = []

    participant_exposure_map: Dict[str, Dict[str, Any]] = {}
    participant_conmeds_map: Dict[str, List[Dict[str, Any]]] = {}

    for p in participants_df.itertuples(index=False):
        pid = p.participant_id
        tid = p.trial_id
        t_start, t_snap = trial_dates_lookup[tid]

        if pd.isna(p.enrollment_date) or p.participant_status == "screen_failed":
            continue

        enroll_dt = pd.Timestamp(p.enrollment_date)
        arms = trial_arms_lookup[tid]
        chosen_arm = arms[0] if rng.random() < 0.55 else arms[1]
        prod_id = chosen_arm["investigational_product_id"]

        # ~4% of enrolled participants remain unexposed (e.g., withdrew prior to first dose)
        if rng.random() < 0.04:
            exp_id = f"EXP_{pid}"
            exp_rec = {
                "exposure_id": exp_id,
                "participant_id": pid,
                "trial_id": tid,
                "treatment_arm_id": chosen_arm["treatment_arm_id"],
                "investigational_product_id": prod_id,
                "actual_dose": 0.0,
                "dose_unit": chosen_arm["dose_unit"],
                "frequency": "None",
                "route": "None",
                "treatment_start_date": None,
                "treatment_end_date": None,
                "interruption_date": None,
                "dose_modification": "None",
                "adherence_status": "Not_Initiated",
                "exposure_status": "Unexposed",
                "is_synthetic": True,
            }
            exposure_rows.append(exp_rec)
            participant_exposure_map[pid] = exp_rec
            continue

        # Treatment starts 0 to 5 days after enrollment (bounded by snapshot)
        start_offset = min(int(rng.integers(0, 6)), max(0, (t_snap - enroll_dt).days))
        tx_start = enroll_dt + pd.Timedelta(days=start_offset)

        # Planned duration up to 120 days or snapshot
        planned_end = min(tx_start + pd.Timedelta(days=120), t_snap)
        tx_span = max(0, (planned_end - tx_start).days)

        dose_mod = "None"
        interruption_dt = None
        tx_end = None if (planned_end == t_snap and p.participant_status == "enrolled") else planned_end
        exp_status = "Ongoing" if tx_end is None else "Completed"
        actual_dose = chosen_arm["planned_dose"]

        # Simulate realistic dose modifications or interruptions in ~12% of exposed patients
        mod_roll = rng.random()
        if tx_span >= 10:
            if mod_roll < 0.05:
                dose_mod = "Dose_Reduced"
                actual_dose = round(chosen_arm["planned_dose"] * 0.5, 2)
                interruption_dt = tx_start + pd.Timedelta(days=int(rng.integers(5, tx_span + 1)))
            elif mod_roll < 0.09:
                dose_mod = "Temporarily_Held"
                interruption_dt = tx_start + pd.Timedelta(days=int(rng.integers(5, tx_span + 1)))
                exp_status = "Interrupted"
            elif mod_roll < 0.12:
                dose_mod = "Discontinued"
                interruption_dt = tx_start + pd.Timedelta(days=int(rng.integers(5, tx_span + 1)))
                tx_end = interruption_dt
                exp_status = "Discontinued"

        adherence = str(rng.choice(["High", "Moderate", "Low"], p=[0.74, 0.19, 0.07]))
        route_val = chosen_arm["administration_route"]
        freq_val = chosen_arm["frequency"]

        # Inject ~1.5% realistic incomplete/unknown exposure fields for data-quality testing
        if rng.random() < 0.010:
            actual_dose = None
        if rng.random() < 0.008:
            route_val = "Unknown"
        if rng.random() < 0.006:
            adherence = "Unknown"

        exp_rec = {
            "exposure_id": f"EXP_{pid}",
            "participant_id": pid,
            "trial_id": tid,
            "treatment_arm_id": chosen_arm["treatment_arm_id"],
            "investigational_product_id": prod_id,
            "actual_dose": actual_dose,
            "dose_unit": chosen_arm["dose_unit"],
            "frequency": freq_val,
            "route": route_val,
            "treatment_start_date": tx_start.date(),
            "treatment_end_date": tx_end.date() if tx_end is not None else None,
            "interruption_date": interruption_dt.date() if interruption_dt is not None else None,
            "dose_modification": dose_mod,
            "adherence_status": adherence,
            "exposure_status": exp_status,
            "is_synthetic": True,
        }
        exposure_rows.append(exp_rec)
        participant_exposure_map[pid] = exp_rec

        # Concomitant medications (0 to 3 per participant, driven partly by current_medication_risk)
        n_conmed = int(rng.poisson(1.4 if p.current_medication_risk == 1 else 0.35))
        n_conmed = min(n_conmed, 4)
        p_conmeds = []
        for cm_idx in range(n_conmed):
            med_name, med_form, med_dose, med_freq, med_route, med_ind = CONMED_POOL[int(rng.integers(0, len(CONMED_POOL)))]
            # Some conmeds start before enrollment/prediction, some start near end of study
            cm_offset = int(rng.integers(-30, max(1, (t_snap - enroll_dt).days + 1)))
            cm_start = max(t_start, enroll_dt + pd.Timedelta(days=cm_offset))
            cm_end = None if rng.random() < 0.65 else min(t_snap, cm_start + pd.Timedelta(days=int(rng.integers(7, 90))))
            cm_rec = {
                "medication_id": f"CM_{pid}_{cm_idx + 1}",
                "participant_id": pid,
                "trial_id": tid,
                "medication_name": med_name if rng.random() > 0.01 else None,  # 1% missing med name test case
                "formulation": med_form,
                "dose": med_dose,
                "frequency": med_freq,
                "route": med_route,
                "start_date": cm_start.date(),
                "end_date": cm_end.date() if cm_end is not None else None,
                "indication": med_ind,
                "is_synthetic": True,
            }
            conmed_rows.append(cm_rec)
            p_conmeds.append(cm_rec)
        participant_conmeds_map[pid] = p_conmeds

    exposure_df = pd.DataFrame(exposure_rows)
    conmed_df = pd.DataFrame(conmed_rows)

    # 4. Generate Enhanced Adverse Events & Separate Simulated Causality Assessments
    print("[v3 Generator] Generating structured adverse events and simulated causality assessments...")
    ae_rows: List[Dict[str, Any]] = []
    causality_rows: List[Dict[str, Any]] = []

    trial_snap_map = trials_df.set_index("trial_id")["snapshot_date"].to_dict()
    event_terms = list(AE_DETAILS_MAP.keys())

    # Pre-index participant visit misses for realistic safety signal generation
    overdue_by_p = (
        visits_df[visits_df["visit_status"] == "overdue"]
        .groupby("participant_id")
        .size()
        .to_dict()
    )

    for p in participants_df.itertuples(index=False):
        pid = p.participant_id
        tid = p.trial_id
        sid = p.site_id
        if pd.isna(p.enrollment_date) or p.participant_status == "screen_failed":
            continue

        enroll_dt = pd.Timestamp(p.enrollment_date)
        snap_dt = pd.Timestamp(trial_snap_map[tid])
        exp_rec = participant_exposure_map.get(pid)
        p_conmeds = participant_conmeds_map.get(pid, [])

        # Exposure-influenced synthetic event count (still stochastic)
        is_exposed = exp_rec is not None and exp_rec["exposure_status"] != "Unexposed"
        prod_id = exp_rec["investigational_product_id"] if exp_rec else None
        prod_shift = product_risk_map.get(prod_id, 0.0) if is_exposed else 0.0
        missed_cnt = overdue_by_p.get(pid, 0)

        lam_ae = 0.72 + (0.15 if is_exposed else 0.0) + len(p_conmeds) * 0.08 + prod_shift * 2.5
        num_ae = int(rng.poisson(lam_ae))

        for ae_idx in range(num_ae):
            # If exposed and scenario intends exposure-related timing, place onset >= tx_start when possible
            if is_exposed and exp_rec["treatment_start_date"] is not None and rng.random() < 0.85:
                min_onset = pd.Timestamp(exp_rec["treatment_start_date"])
            else:
                min_onset = enroll_dt

            span_days = max(0, (snap_dt - min_onset).days)
            onset_dt = min_onset + pd.Timedelta(days=int(rng.integers(0, span_days + 1)))

            duration = int(rng.integers(1, 21))
            end_dt = onset_dt + pd.Timedelta(days=duration)
            if end_dt > snap_dt:
                end_dt = None

            term = str(rng.choice(event_terms))
            desc, _, expectedness = AE_DETAILS_MAP[term]
            severity = str(rng.choice(["Mild", "Moderate", "Severe"], p=[0.64, 0.28, 0.08]))

            # SAE probability reflects baseline + exposure + product category + conmed burden + adherence/missed visits
            sae_prob = float(np.clip(
                0.025
                + ((p.age - 18) / 57.0) * 0.06
                + p.medical_history_score * 0.012
                + p.current_medication_risk * 0.04
                + len(p_conmeds) * 0.015
                + prod_shift
                + min(missed_cnt, 3) * 0.015
                + (0.02 if (exp_rec and exp_rec["dose_modification"] != "None") else 0.0),
                0.02, 0.35
            ))
            is_sae = bool(rng.random() < sae_prob or severity == "Severe")

            if is_sae:
                seriousness = str(rng.choice(
                    ["Hospitalization", "Life_Threatening", "Other_Medically_Important"],
                    p=[0.55, 0.15, 0.30]
                ))
                hosp_ind = (seriousness == "Hospitalization")
                action = str(rng.choice(["Dose_Reduced", "Drug_Interrupted", "Drug_Withdrawn", "None"], p=[0.25, 0.35, 0.25, 0.15]))
                tx_int = action in ["Drug_Interrupted", "Drug_Withdrawn"]
                outcome = str(rng.choice(["Recovered", "Recovering", "Resolved_with_Sequelae"], p=[0.60, 0.30, 0.10]))
                rep_days = 7 if (severity == "Severe" or seriousness == "Life_Threatening") else 15
            else:
                seriousness = "Non_Serious"
                hosp_ind = False
                action = str(rng.choice(["None", "Dose_Reduced"], p=[0.90, 0.10]))
                tx_int = False
                outcome = str(rng.choice(["Recovered", "Recovering"], p=[0.85, 0.15]))
                rep_days = 30

            rep_deadline = onset_dt + pd.Timedelta(days=rep_days)
            if snap_dt >= rep_deadline:
                if rng.random() < 0.92:
                    rep_date = onset_dt + pd.Timedelta(days=int(rng.integers(1, rep_days + 1)))
                    rep_status = "Reported On Time"
                else:
                    rep_date = min(snap_dt, rep_deadline + pd.Timedelta(days=int(rng.integers(1, 7))))
                    rep_status = "Overdue Reporting"
            else:
                rep_date = None
                rep_status = "Pending Review"

            ae_id = f"AE_{pid}_{ae_idx + 1}"
            ae_rows.append({
                "adverse_event_id": ae_id,
                "event_id": ae_id,
                "participant_id": pid,
                "trial_id": tid,
                "site_id": sid,
                "investigational_product_exposure_id": exp_rec["exposure_id"] if (exp_rec and is_exposed) else None,
                "event_term": term,
                "event_description": desc,
                "onset_date": onset_dt.date(),
                "end_date": end_dt.date() if end_dt is not None else None,
                "severity": severity,
                "seriousness": seriousness,
                "expectedness": expectedness,
                "outcome": outcome,
                "action_taken": action,
                "treatment_interruption": tx_int,
                "hospitalization_indicator": hosp_ind,
                "SAE_indicator": is_sae,
                "is_serious": is_sae,
                "reporting_date": rep_date.date() if rep_date is not None else None,
                "reporting_deadline": rep_deadline.date(),
                "reporting_status": rep_status,
                "is_synthetic": True,
            })

            # Separate Simulated Causality Assessment (1-10 days after onset)
            assess_dt = onset_dt + pd.Timedelta(days=int(rng.integers(1, 11)))
            if not is_exposed or (exp_rec["treatment_start_date"] and onset_dt < pd.Timestamp(exp_rec["treatment_start_date"])):
                causality_cat = str(rng.choice(["Unrelated", "Not yet assessed"], p=[0.80, 0.20]))
                rationale = "Simulated: Event occurred without active investigational product exposure."
                suspected_prod = None
            elif prod_id == "PROD_PLAC_10":
                causality_cat = str(rng.choice(["Unlikely related", "Unrelated", "Possibly related"], p=[0.45, 0.45, 0.10]))
                rationale = "Simulated: Participant assigned to placebo comparator arm."
                suspected_prod = prod_id
            else:
                causality_cat = str(rng.choice(
                    ["Related", "Possibly related", "Unlikely related", "Unrelated", "Unassessable", "Not yet assessed"],
                    p=[0.12, 0.33, 0.25, 0.15, 0.07, 0.08]
                ))
                rationale = f"Simulated prototype causality ({causality_cat}) pending clinical investigator verification."
                suspected_prod = prod_id

            if causality_cat in ["Unassessable", "Not yet assessed"]:
                assess_status = "Pending_Investigator_Review" if causality_cat == "Not yet assessed" else "Incomplete"
                assess_method = "Pending"
                final_assess_dt = None if causality_cat == "Not yet assessed" else min(snap_dt, assess_dt).date()
            else:
                assess_status = "Simulated_Draft"
                assess_method = str(rng.choice(["WHO-UMC", "Naranjo"]))
                final_assess_dt = min(snap_dt, assess_dt).date()

            causality_rows.append({
                "assessment_id": f"CAUS_{ae_id}",
                "adverse_event_id": ae_id,
                "assessed_by_role": str(rng.choice(["Principal_Investigator", "Safety_Officer"])),
                "suspected_product_id": suspected_prod,
                "causality_category": causality_cat,
                "causality_rationale": rationale,
                "assessment_date": final_assess_dt,
                "assessment_method": assess_method,
                "assessment_status": assess_status,
                "is_simulated_causality": True,
                "is_synthetic": True,
            })

    ae_df = pd.DataFrame(ae_rows)
    causality_df = pd.DataFrame(causality_rows)

    # 5. Build Strict Prediction-Time Patient Future SAE Dataset (`patient_risk_v3.csv`)
    print("[v3 Generator] Building leak-free prediction-time patient_risk_v3.csv...")
    ae_by_p = {pid: grp.copy() for pid, grp in ae_df.groupby("participant_id")}
    visits_by_p = {pid: grp.copy() for pid, grp in visits_df.groupby("participant_id")}

    patient_risk_v3_rows: List[Dict[str, Any]] = []

    for p in participants_df.itertuples(index=False):
        if pd.isna(p.enrollment_date) or p.participant_status == "screen_failed":
            continue

        pid = p.participant_id
        tid = p.trial_id
        sid = p.site_id
        enroll_dt = pd.Timestamp(p.enrollment_date)
        snap_dt = pd.Timestamp(trial_snap_map[tid])
        pred_dt = snap_dt - pd.Timedelta(days=30)

        if enroll_dt > pred_dt:
            continue

        p_aes = ae_by_p.get(pid, ae_df.iloc[0:0]).copy()
        if not p_aes.empty:
            p_aes["onset_dt"] = pd.to_datetime(p_aes["onset_date"])
            hist_aes = p_aes[p_aes["onset_dt"] <= pred_dt]
            fut_aes = p_aes[(p_aes["onset_dt"] > pred_dt) & (p_aes["onset_dt"] <= snap_dt)]
        else:
            hist_aes = p_aes
            fut_aes = p_aes

        p_vis = visits_by_p.get(pid, visits_df.iloc[0:0]).copy()
        if not p_vis.empty:
            p_vis["planned_dt"] = pd.to_datetime(p_vis["planned_visit_date"])
            p_vis["actual_dt"] = pd.to_datetime(p_vis["actual_visit_date"])
            hist_vis = p_vis[p_vis["planned_dt"] <= pred_dt]
            comp_vis = hist_vis[(hist_vis["visit_status"] == "completed") & hist_vis["actual_dt"].notna() & (hist_vis["actual_dt"] <= pred_dt)]
        else:
            hist_vis = p_vis
            comp_vis = p_vis

        if not comp_vis.empty:
            days_since_visit = (pred_dt - comp_vis["actual_dt"].max()).days
        else:
            days_since_visit = (pred_dt - enroll_dt).days

        # Treatment exposure strictly known at <= pred_dt
        exp_rec = participant_exposure_map.get(pid)
        is_exposed_prior = 0
        prod_cat = "Unexposed"
        form_type = "None"
        dose_val = 0.0
        route_val = "None"
        freq_val = "None"
        exp_duration = 0
        prior_dose_mod = 0
        prior_tx_int = 0
        is_ctrl = 0

        if exp_rec and exp_rec["treatment_start_date"] is not None:
            tx_start_dt = pd.Timestamp(exp_rec["treatment_start_date"])
            if tx_start_dt <= pred_dt:
                is_exposed_prior = 1
                p_meta = product_meta_map[exp_rec["investigational_product_id"]]
                prod_cat = p_meta["product_category"]
                form_type = p_meta["formulation_type"]
                dose_val = float(exp_rec["actual_dose"]) if pd.notna(exp_rec["actual_dose"]) else np.nan
                route_val = exp_rec["route"] or "Unknown"
                freq_val = exp_rec["frequency"] or "Unknown"
                is_ctrl = 1 if p_meta["product_category"] in ["Placebo", "Comparator"] else 0

                tx_end_bound = pred_dt
                if exp_rec["treatment_end_date"] is not None:
                    tx_end_dt = pd.Timestamp(exp_rec["treatment_end_date"])
                    if tx_end_dt < pred_dt:
                        tx_end_bound = tx_end_dt
                exp_duration = max(0, (tx_end_bound - tx_start_dt).days)

                # ONLY include dose modifications / interruptions that occurred on or before pred_dt!
                if exp_rec["interruption_date"] is not None:
                    int_dt = pd.Timestamp(exp_rec["interruption_date"])
                    if int_dt <= pred_dt:
                        prior_tx_int = 1
                        if exp_rec["dose_modification"] != "None":
                            prior_dose_mod = 1

        # Concomitant medications started on or before pred_dt
        p_conmeds = participant_conmeds_map.get(pid, [])
        conmed_count_prior = sum(1 for cm in p_conmeds if pd.Timestamp(cm["start_date"]) <= pred_dt)

        future_sae = int(fut_aes["SAE_indicator"].astype(bool).any()) if not fut_aes.empty else 0

        patient_risk_v3_rows.append({
            "participant_id": pid,
            "trial_id": tid,
            "site_id": sid,
            "prediction_date": pred_dt.date(),
            "outcome_window_start": pred_dt.date(),
            "outcome_window_end": snap_dt.date(),
            # Baseline 7 features
            "age": int(p.age),
            "medical_history_score": int(p.medical_history_score),
            "previous_adverse_events": int(len(hist_aes)),
            "previous_serious_events": int(hist_aes["SAE_indicator"].astype(bool).sum()) if not hist_aes.empty else 0,
            "visit_missed_count": int((hist_vis["visit_status"] == "overdue").sum()) if not hist_vis.empty else 0,
            "days_since_last_visit": int(max(0, days_since_visit)),
            "current_medication_risk": int(p.current_medication_risk),
            # New prediction-time treatment exposure & co-medication features
            "is_exposed_at_pred_date": is_exposed_prior,
            "product_category": prod_cat,
            "formulation_type": form_type,
            "actual_dose": dose_val,
            "administration_route": route_val,
            "frequency": freq_val,
            "exposure_duration_days": int(exp_duration),
            "prior_dose_modification": int(prior_dose_mod),
            "prior_treatment_interruption": int(prior_tx_int),
            "concomitant_medication_count": int(conmed_count_prior),
            "is_control_or_placebo": int(is_ctrl),
            # Target
            "future_sae": future_sae,
            "is_synthetic": True,
        })

    patient_risk_v3_df = pd.DataFrame(patient_risk_v3_rows)

    # 6. Create an explicit Data-Quality Quarantine Test Sample (for validation testing & Case Studies)
    # Kept cleanly in `data_quality_test_cases.csv` so validation catches them explicitly while clean tables remain usable
    dq_issues = pd.DataFrame([
        {"issue_id": "DQ_001", "table_name": "patient_treatment_exposure", "record_id": "EXP_DQ_MISSING_DOSE", "issue_type": "Missing Dose", "problem": "actual_dose is NULL while exposure_status is Ongoing", "severity": "Medium"},
        {"issue_id": "DQ_002", "table_name": "patient_treatment_exposure", "record_id": "EXP_DQ_INVALID_DATES", "issue_type": "Invalid Exposure Dates", "problem": "treatment_end_date (2026-02-01) precedes treatment_start_date (2026-03-10)", "severity": "Critical"},
        {"issue_id": "DQ_003", "table_name": "investigational_products", "record_id": "PROD_008", "issue_type": "Missing Formulation Details", "problem": "manufacturer='Unknown' and composition_summary='Not provided'", "severity": "Low"},
        {"issue_id": "DQ_004", "table_name": "adverse_events", "record_id": "AE_DQ_MISSING_ONSET", "issue_type": "Missing Onset Date", "problem": "onset_date is NULL for a reported Moderate adverse event", "severity": "Critical"},
        {"issue_id": "DQ_005", "table_name": "adverse_events", "record_id": "AE_DQ_ORPHAN_PARTICIPANT", "issue_type": "Missing Participant Linkage", "problem": "participant_id 'UNKNOWN_P999' does not exist in participants table", "severity": "Critical"},
        {"issue_id": "DQ_006", "table_name": "adverse_events", "record_id": "AE_DQ_DUPLICATE", "issue_type": "Duplicate Event Record", "problem": "Duplicate event_id submitted twice for same onset_date and event_term", "severity": "High"},
        {"issue_id": "DQ_007", "table_name": "concomitant_medications", "record_id": "CM_DQ_MISSING_NAME", "issue_type": "Missing Medicine Name", "problem": "medication_name is NULL on concomitant medication record", "severity": "Medium"},
        {"issue_id": "DQ_008", "table_name": "adverse_event_causality_assessments", "record_id": "CAUS_DQ_UNASSESSABLE", "issue_type": "Unknown Causality", "problem": "causality_category='Unassessable' due to missing exposure start date", "severity": "Medium"},
    ])

    # Save all datasets to synthetic_v3/
    datasets = {
        "trials.csv": trials_df,
        "research_sites.csv": research_sites_df,
        "trial_sites.csv": trial_sites_df,
        "participants.csv": participants_df,
        "visits.csv": visits_df,
        "investigational_products.csv": products_df,
        "formulation_ingredients.csv": ingredients_df,
        "treatment_arms.csv": treatment_arms_df,
        "patient_treatment_exposure.csv": exposure_df,
        "concomitant_medications.csv": conmed_df,
        "adverse_events_v3.csv": ae_df,
        "causality_assessments.csv": causality_df,
        "patient_risk_v3.csv": patient_risk_v3_df,
        "data_quality_test_cases.csv": dq_issues,
    }

    for fname, df in datasets.items():
        out_path = output_dir / fname
        df.to_csv(out_path, index=False)
        print(f"[v3 Generator] Saved {fname}: {len(df):,} rows, {df.shape[1]} cols")

    manifest = {
        "generator_version": GENERATOR_VERSION,
        "generated_at": gen_time,
        "random_seed": seed,
        "data_source": DATA_SOURCE,
        "base_v2_source": str(source_dir),
        "counts": {fname: int(len(df)) for fname, df in datasets.items()},
        "patient_risk_v3_future_sae_rate": float(patient_risk_v3_df["future_sae"].mean()),
        "incomplete_exposure_rows": {
            "missing_actual_dose": int(exposure_df["actual_dose"].isna().sum()),
            "unknown_route": int((exposure_df["route"] == "Unknown").sum()),
            "unknown_adherence": int((exposure_df["adherence_status"] == "Unknown").sum()),
        },
        "missing_conmed_names": int(conmed_df["medication_name"].isna().sum()) if not conmed_df.empty else 0,
        "causality_distribution": causality_df["causality_category"].value_counts().to_dict(),
        "disclaimer": "All datasets, medicines, exposures, adverse events, and causality labels are strictly synthetic for prototyping and expert review.",
    }
    with open(output_dir / "dataset_manifest_v3.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"[v3 Generator] Manifest saved to {output_dir / 'dataset_manifest_v3.json'}")
    return datasets


if __name__ == "__main__":
    generate_v3_clinical_datasets()
