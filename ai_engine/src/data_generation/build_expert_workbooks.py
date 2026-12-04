"""AyuTrack / AIIA CTMS - Expert Validation Workbooks & Word Forms Builder.

Generates:
1. MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx
2. ADVERSE_EVENT_DATA_DICTIONARY.xlsx
3. PATIENT_RISK_FEATURE_DICTIONARY.xlsx
4. SAMPLE_CLINICAL_RECORDS.xlsx (12 linked tabs, 25 coherent participants)
5. MEDICINE_EXPOSURE_CASE_STUDIES.xlsx (5 scenarios from synthetic_v3)
6. ADVERSE_EVENT_CASE_STUDIES.xlsx (5 scenarios from synthetic_v3)
7. SAE_RISK_PREDICTION_EXAMPLES.xlsx (real v3 model predictions + SHAP on test set)
8. DATA_QUALITY_ISSUES.xlsx (actual observed issues + representative validation scenarios)
9. EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx
10. EXPERT_FEEDBACK_FORM.docx
"""

import json
from pathlib import Path
from typing import Any, Dict, List
import docx
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
import pandas as pd

from ai_engine.config.settings import DATA_DIR, PROJECT_ROOT, RESULTS_DIR, SAFETY_SIGNAL_V3_FEATURES
from ai_engine.src.prediction import predict_safety_signal_v3


V3_DIR = DATA_DIR / "synthetic_v3"
OUT_DIR = PROJECT_ROOT / "expert_validation"
OUT_DIR.mkdir(parents=True, exist_ok=True)

HEADER_FILL = PatternFill(start_color="1F4E79", end_color="1F4E79", fill_type="solid")
BANNER_FILL = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
BANNER_FONT = Font(name="Calibri", size=11, bold=True, color="9C0006")
DATA_FONT = Font(name="Calibri", size=10)
THIN_SIDE = Side(border_style="thin", color="D9D9D9")
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)


def _style_worksheet(ws, df: pd.DataFrame, banner_text: str = None, col_widths: List[int] = None):
    """Write DataFrame to an openpyxl worksheet with clean headers, optional banner, and wrapping."""
    start_row = 1
    if banner_text:
        ws.cell(row=1, column=1, value=banner_text)
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max(1, len(df.columns)))
        bcell = ws.cell(row=1, column=1)
        bcell.fill = BANNER_FILL
        bcell.font = BANNER_FONT
        bcell.alignment = Alignment(horizontal="center", vertical="center")
        start_row = 2

    headers = list(df.columns)
    for c_idx, h in enumerate(headers, start=1):
        cell = ws.cell(row=start_row, column=c_idx, value=h)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = CELL_BORDER

    for r_offset, row in enumerate(df.itertuples(index=False), start=start_row + 1):
        for c_idx, val in enumerate(row, start=1):
            clean_val = "" if pd.isna(val) else val
            if isinstance(clean_val, (bool,)):
                clean_val = str(clean_val)
            cell = ws.cell(row=r_offset, column=c_idx, value=clean_val)
            cell.font = DATA_FONT
            cell.border = CELL_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

    ws.freeze_panes = f"A{start_row + 1}"
    for c_idx, h in enumerate(headers, start=1):
        width = col_widths[c_idx - 1] if (col_widths and c_idx - 1 < len(col_widths)) else min(42, max(16, len(str(h)) + 6))
        ws.column_dimensions[openpyxl.utils.get_column_letter(c_idx)].width = width


def build_dictionary_workbook(filename: str, sheet_name: str, rows: List[Dict[str, str]]):
    """Create a formatted clinical data dictionary workbook with Section 7B columns."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = sheet_name
    df = pd.DataFrame(rows)
    _style_worksheet(
        ws,
        df,
        banner_text="AYUTRACK / AIIA CTMS — DERIVED FROM IMPLEMENTED SCHEMA & SYNTHETIC V3 DATA (PROTOTYPE)",
        col_widths=[26, 28, 42, 16, 26, 30, 14, 28, 18, 12, 20],
    )
    wb.save(OUT_DIR / filename)
    print(f"Saved {OUT_DIR / filename} ({len(df)} rows)")


def build_all_dictionaries():
    """Build the 3 required clinical & ML data dictionaries."""
    med_rows = [
        # investigational_products
        {"Table / Dataset Name": "investigational_products", "Column Name": "product_id", "Description": "Unique synthetic product identifier (PK)", "Data Type": "VARCHAR(64)", "Example Value": "PROD_001", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "product_name", "Description": "Code or name of the investigational medicine", "Data Type": "VARCHAR(255)", "Example Value": "AYU-SYNTH-MET-01", "Allowed Values": "Non-empty string", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "formulation_name", "Description": "Full formulation title (e.g., Churna, Kwatha, Vati)", "Data Type": "VARCHAR(255)", "Example Value": "Synthetic Polyherbal Glyco-Support Churna", "Allowed Values": "Text or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "formulation_type", "Description": "Ayurveda or pharmaceutical dosage form", "Data Type": "VARCHAR(100)", "Example Value": "Churna", "Allowed Values": "Kwatha, Churna, Vati, Ghrita, Avaleha, Capsule, Tablet, Placebo, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "composition_summary", "Description": "Summary text of ingredients; marked Not provided if blinded", "Data Type": "TEXT", "Example Value": "Fictional Botanical Blend A (500 mg)...", "Allowed Values": "Text or Not provided", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "manufacturer", "Description": "Pharmacy or sponsor manufacturing site", "Data Type": "VARCHAR(255)", "Example Value": "Synthetic Research Pharmacy Unit A", "Allowed Values": "Text or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "product_batch_number", "Description": "Manufacturing batch / lot reference", "Data Type": "VARCHAR(100)", "Example Value": "BATCH-SYN-2026-01A", "Allowed Values": "Alphanumeric or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "product_category", "Description": "Broad product class for safety modeling", "Data Type": "VARCHAR(100)", "Example Value": "Classical_Ayurvedic", "Allowed Values": "Classical_Ayurvedic, Standardized_Herbal_Extract, Herbo_Mineral, Comparator, Placebo", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "investigational_products", "Column Name": "product_description", "Description": "Descriptive summary of prototype formulation", "Data Type": "TEXT", "Example Value": "Fictional polyherbal powder formulation...", "Allowed Values": "Free text", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        # formulation_ingredients
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "ingredient_record_id", "Description": "Unique ingredient-product row ID (PK)", "Data Type": "VARCHAR(128)", "Example Value": "ING_PROD_001_01", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "product_id", "Description": "FK to investigational_products", "Data Type": "VARCHAR(64)", "Example Value": "PROD_001", "Allowed Values": "Valid product_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "ingredient_name", "Description": "Individual herbal/mineral/excipient ingredient", "Data Type": "VARCHAR(255)", "Example Value": "Fictional Botanical Powder A", "Allowed Values": "Non-empty string", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "botanical_or_chemical_name", "Description": "Botanical binomial or chemical nomenclature", "Data Type": "VARCHAR(255)", "Example Value": "Botanica synth-a", "Allowed Values": "Text or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "part_used", "Description": "Plant part or mineral form (Root, Leaf, Bark, etc.)", "Data Type": "VARCHAR(100)", "Example Value": "Rhizome", "Allowed Values": "Text or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "ingredient_quantity", "Description": "Numeric quantity per unit dose (nullable if unknown)", "Data Type": "DECIMAL(10,3)", "Example Value": "500.0", "Allowed Values": ">= 0 or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "quantity_unit", "Description": "Unit of ingredient quantity", "Data Type": "VARCHAR(50)", "Example Value": "mg", "Allowed Values": "mg, g, mL, %, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "formulation_ingredients", "Column Name": "is_active_constituent", "Description": "Flag distinguishing active constituent vs carrier/excipient", "Data Type": "BOOLEAN", "Example Value": "True", "Allowed Values": "True, False", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        # treatment_arms
        {"Table / Dataset Name": "treatment_arms", "Column Name": "treatment_arm_id", "Description": "Unique trial intervention arm ID (PK)", "Data Type": "VARCHAR(128)", "Example Value": "ARM_TRIAL_0001_EXP", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "trial_id", "Description": "FK to clinical_trials", "Data Type": "VARCHAR(64)", "Example Value": "TRIAL_0001", "Allowed Values": "Valid trial_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "arm_name", "Description": "Protocol arm display title", "Data Type": "VARCHAR(150)", "Example Value": "Investigational Arm (AYU-SYNTH-RESP-02)", "Allowed Values": "Text", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "intervention_type", "Description": "Investigational vs Active Comparator vs Placebo", "Data Type": "VARCHAR(100)", "Example Value": "Investigational_Product", "Allowed Values": "Investigational_Product, Active_Comparator, Placebo, Standard_of_Care", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "investigational_product_id", "Description": "FK to investigational_products", "Data Type": "VARCHAR(64)", "Example Value": "PROD_002", "Allowed Values": "Valid product_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "planned_dose", "Description": "Protocol-specified dose amount", "Data Type": "DECIMAL(10,2)", "Example Value": "30.0", "Allowed Values": ">= 0", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "dose_unit", "Description": "Unit for planned dose", "Data Type": "VARCHAR(50)", "Example Value": "mL", "Allowed Values": "mg, mL, g, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "administration_route", "Description": "Planned route (Oral, Oral_Decoction, Topical, etc.)", "Data Type": "VARCHAR(100)", "Example Value": "Oral_Decoction", "Allowed Values": "Oral, Oral_Decoction, Topical, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "frequency", "Description": "Planned dosing schedule", "Data Type": "VARCHAR(100)", "Example Value": "BID", "Allowed Values": "OD, BID, TID, PRN, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "planned_duration_days", "Description": "Planned treatment duration in days", "Data Type": "INT", "Example Value": "120", "Allowed Values": "> 0", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "treatment_arms", "Column Name": "control_or_comparator_indicator", "Description": "Flag identifying control/placebo vs experimental arm", "Data Type": "BOOLEAN", "Example Value": "False", "Allowed Values": "True, False", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        # patient_treatment_exposure
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "exposure_id", "Description": "Unique participant treatment exposure record ID (PK)", "Data Type": "VARCHAR(128)", "Example Value": "EXP_SITE_002_TRIAL_0001_P002", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "participant_id", "Description": "FK to participants", "Data Type": "VARCHAR(128)", "Example Value": "SITE_002_TRIAL_0001_P002", "Allowed Values": "Valid participant_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "actual_dose", "Description": "Actual administered dose (nullable to test missingness)", "Data Type": "DECIMAL(10,2)", "Example Value": "500.0", "Allowed Values": ">= 0 or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes (if started <= pred_date)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "treatment_start_date", "Description": "First administration date (>= enrollment_date)", "Data Type": "DATE", "Example Value": "2026-01-25", "Allowed Values": "Date or NULL if Unexposed", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes (filtered <= pred_date)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "treatment_end_date", "Description": "Last administration date (NULL if ongoing)", "Data Type": "DATE", "Example Value": "2026-05-25", "Allowed Values": ">= treatment_start_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Only if <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "interruption_date", "Description": "Date of dose modification or temporary hold", "Data Type": "DATE", "Example Value": "2026-03-14", "Allowed Values": ">= treatment_start_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Only if <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "dose_modification", "Description": "Nature of protocol modification", "Data Type": "VARCHAR(100)", "Example Value": "Dose_Reduced", "Allowed Values": "None, Dose_Reduced, Dose_Increased, Temporarily_Held, Discontinued, Unknown", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Only if interruption_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "adherence_status", "Description": "Participant dosing adherence tier", "Data Type": "VARCHAR(50)", "Example Value": "High", "Allowed Values": "High, Moderate, Low, Not_Initiated, Unknown", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_treatment_exposure", "Column Name": "exposure_status", "Description": "Lifecycle state of treatment exposure", "Data Type": "VARCHAR(50)", "Example Value": "Ongoing", "Allowed Values": "Ongoing, Completed, Interrupted, Discontinued, Unexposed, Unknown", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Only status as of pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        # concomitant_medications
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "medication_id", "Description": "Unique concomitant medication ID (PK)", "Data Type": "VARCHAR(128)", "Example Value": "CM_SITE_002_TRIAL_0001_P002_1", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "medication_name", "Description": "Co-medication name (nullable for DQ test cases)", "Data Type": "VARCHAR(255)", "Example Value": "Synthetic Antihypertensive A", "Allowed Values": "Text or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "If start_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "formulation", "Description": "Dosage form of concomitant therapy", "Data Type": "VARCHAR(150)", "Example Value": "Tablet", "Allowed Values": "Tablet, Capsule, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "If start_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "dose", "Description": "Recorded dose string", "Data Type": "VARCHAR(100)", "Example Value": "5 mg", "Allowed Values": "Text or Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "If start_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "start_date", "Description": "Date concomitant therapy began", "Data Type": "DATE", "Example Value": "2026-02-10", "Allowed Values": "Valid Date", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Used for <= pred_date filter", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "end_date", "Description": "Date concomitant therapy stopped (NULL if ongoing)", "Data Type": "DATE", "Example Value": "2026-04-01", "Allowed Values": ">= start_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Only if <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "concomitant_medications", "Column Name": "indication", "Description": "Clinical reason for concomitant medication", "Data Type": "VARCHAR(255)", "Example Value": "Hypertension", "Allowed Values": "Text or Self-Reported", "Mandatory / Optional": "Optional", "Source or Derivation": "Implemented schema_v3_clinical.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
    ]
    build_dictionary_workbook("MEDICINE_AND_FORMULATION_DATA_DICTIONARY.xlsx", "Medicine & Exposure Dict", med_rows)

    ae_rows = [
        {"Table / Dataset Name": "adverse_events", "Column Name": "adverse_event_id / event_id", "Description": "Unique adverse event identifier (PK)", "Data Type": "VARCHAR(128)", "Example Value": "AE_SITE_002_TRIAL_0001_P002_1", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql & adverse_events_v3.csv", "Available at Prediction Time": "Yes (count <= pred_date)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "participant_id", "Description": "FK to participants", "Data Type": "VARCHAR(128)", "Example Value": "SITE_002_TRIAL_0001_P002", "Allowed Values": "Valid participant_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "investigational_product_exposure_id", "Description": "Optional FK link to patient_treatment_exposure", "Data Type": "VARCHAR(128)", "Example Value": "EXP_SITE_002_TRIAL_0001_P002", "Allowed Values": "Valid exposure_id or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only for prior AEs", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "event_term / event_type", "Description": "Standardized adverse event medical term", "Data Type": "VARCHAR(100)", "Example Value": "Dizziness", "Allowed Values": "Nausea, Headache, Dizziness, Fatigue, Digestive_Disorder, Skin_Reaction, Joint_Stiffness", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Only if onset_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "event_description", "Description": "Detailed clinical narrative of the adverse event", "Data Type": "TEXT", "Example Value": "Transient orthostatic dizziness following morning dose", "Allowed Values": "Free text", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only if onset_date <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "onset_date / event_date", "Description": "Date the adverse event began", "Data Type": "DATE", "Example Value": "2026-03-10", "Allowed Values": "Within trial window", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Used for <= pred_date split", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "end_date", "Description": "Resolution date (NULL if event ongoing)", "Data Type": "DATE", "Example Value": "2026-03-18", "Allowed Values": ">= onset_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only if <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "severity", "Description": "Intensity grade of event", "Data Type": "VARCHAR(50)", "Example Value": "Moderate", "Allowed Values": "Mild, Moderate, Severe", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Only for prior AEs", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "seriousness", "Description": "ICH-GCP seriousness criterion", "Data Type": "VARCHAR(100)", "Example Value": "Hospitalization", "Allowed Values": "Non_Serious, Hospitalization, Life_Threatening, Other_Medically_Important", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only for prior AEs", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "expectedness", "Description": "Whether event is listed in Reference Safety Information", "Data Type": "VARCHAR(50)", "Example Value": "Unexpected", "Allowed Values": "Expected, Unexpected, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only for prior AEs", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "outcome", "Description": "Clinical outcome of adverse event", "Data Type": "VARCHAR(100)", "Example Value": "Recovered", "Allowed Values": "Recovered, Recovering, Resolved_with_Sequelae, Unknown", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Only if resolved <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "action_taken", "Description": "Action taken with investigational product", "Data Type": "VARCHAR(100)", "Example Value": "Drug_Interrupted", "Allowed Values": "None, Dose_Reduced, Drug_Interrupted, Drug_Withdrawn", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only if AE <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "treatment_interruption", "Description": "Boolean flag if drug was held/stopped due to AE", "Data Type": "BOOLEAN", "Example Value": "True", "Allowed Values": "True, False", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only if AE <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "hospitalization_indicator", "Description": "Flag indicating inpatient hospitalization", "Data Type": "BOOLEAN", "Example Value": "True", "Allowed Values": "True, False", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "Only if AE <= pred_date", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "SAE_indicator / is_serious", "Description": "Serious Adverse Event binary indicator", "Data Type": "BOOLEAN", "Example Value": "True", "Allowed Values": "True, False", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "Target when in (pred_date, snap_date]", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "reporting_date", "Description": "Actual date SAE was reported to safety desk (NULL if pending)", "Data Type": "DATE", "Example Value": "2026-03-14", "Allowed Values": ">= onset_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "schema.sql (v3 extension)", "Available at Prediction Time": "No (Admin tracking)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_events", "Column Name": "reporting_deadline", "Description": "Statutory reporting deadline (7/15/30 days)", "Data Type": "DATE", "Example Value": "2026-03-25", "Allowed Values": "onset_date + 7/15/30d", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema.sql", "Available at Prediction Time": "No (Admin tracking)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        # causality_assessments
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "assessment_id", "Description": "Unique causality assessment ID (PK)", "Data Type": "VARCHAR(128)", "Example Value": "CAUS_AE_SITE_002_TRIAL_0001_P002_1", "Allowed Values": "Unique ID", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "adverse_event_id", "Description": "FK to adverse_events", "Data Type": "VARCHAR(128)", "Example Value": "AE_SITE_002_TRIAL_0001_P002_1", "Allowed Values": "Valid event_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "assessed_by_role", "Description": "Role of clinician performing causality review", "Data Type": "VARCHAR(100)", "Example Value": "Principal_Investigator", "Allowed Values": "Principal_Investigator, Safety_Officer, Medical_Monitor", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "suspected_product_id", "Description": "FK to investigational_products suspected by investigator", "Data Type": "VARCHAR(64)", "Example Value": "PROD_002", "Allowed Values": "Valid product_id or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "causality_category", "Description": "Investigator clinical causality classification", "Data Type": "VARCHAR(100)", "Example Value": "Possibly related", "Allowed Values": "Related, Possibly related, Unlikely related, Unrelated, Unassessable, Not yet assessed", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes (Simulated)", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "causality_rationale", "Description": "Clinical reasoning supporting assessment", "Data Type": "TEXT", "Example Value": "Simulated prototype causality...", "Allowed Values": "Free text", "Mandatory / Optional": "Optional", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "assessment_date", "Description": "Date investigator recorded causality (>= onset_date)", "Data Type": "DATE", "Example Value": "2026-03-14", "Allowed Values": ">= onset_date or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "assessment_method", "Description": "Standardized pharmacovigilance algorithm used", "Data Type": "VARCHAR(100)", "Example Value": "WHO-UMC", "Allowed Values": "WHO-UMC, Naranjo, Clinical_Judgment, Pending", "Mandatory / Optional": "Optional", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "adverse_event_causality_assessments", "Column Name": "assessment_status", "Description": "Workflow status clearly marking simulated drafts", "Data Type": "VARCHAR(100)", "Example Value": "Simulated_Draft", "Allowed Values": "Simulated_Draft, Pending_Investigator_Review, Incomplete", "Mandatory / Optional": "Mandatory", "Source or Derivation": "schema_v3_clinical.sql", "Available at Prediction Time": "Excluded from ML", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
    ]
    build_dictionary_workbook("ADVERSE_EVENT_DATA_DICTIONARY.xlsx", "Adverse Event & Causality", ae_rows)

    pr_rows = [
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "participant_id", "Description": "Unique participant identifier", "Data Type": "STRING", "Example Value": "SITE_002_TRIAL_0001_P002", "Allowed Values": "Valid participant_id", "Mandatory / Optional": "Mandatory", "Source or Derivation": "participants.csv", "Available at Prediction Time": "ID only (not ML feature)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "No"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "prediction_date", "Description": "Anchor timestamp (snapshot_date - 30 days)", "Data Type": "DATE", "Example Value": "2026-06-16", "Allowed Values": "Valid Date", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived temporal anchor", "Available at Prediction Time": "Anchor timestamp", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "age", "Description": "Participant age in years at baseline", "Data Type": "INT", "Example Value": "58", "Allowed Values": "18 - 75", "Mandatory / Optional": "Mandatory", "Source or Derivation": "participants.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "medical_history_score", "Description": "Synthetic baseline comorbidity burden index", "Data Type": "INT", "Example Value": "3", "Allowed Values": "0 - 5", "Mandatory / Optional": "Mandatory", "Source or Derivation": "participants.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "previous_adverse_events", "Description": "Count of participant AEs with onset_date <= prediction_date", "Data Type": "INT", "Example Value": "1", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from adverse_events_v3.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "previous_serious_events", "Description": "Count of participant SAEs with onset_date <= prediction_date", "Data Type": "INT", "Example Value": "0", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from adverse_events_v3.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "visit_missed_count", "Description": "Count of overdue visits due <= prediction_date", "Data Type": "INT", "Example Value": "1", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from visits.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "days_since_last_visit", "Description": "Days elapsed since last completed visit (or enrollment)", "Data Type": "INT", "Example Value": "24", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from visits.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "current_medication_risk", "Description": "Baseline polypharmacy risk flag", "Data Type": "INT", "Example Value": "1", "Allowed Values": "0, 1", "Mandatory / Optional": "Mandatory", "Source or Derivation": "participants.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "is_exposed_at_pred_date", "Description": "1 if treatment_start_date <= prediction_date, else 0", "Data Type": "INT", "Example Value": "1", "Allowed Values": "0, 1", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from patient_treatment_exposure.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "product_category", "Description": "Category of investigational product/control (or Unexposed)", "Data Type": "STRING", "Example Value": "Classical_Ayurvedic", "Allowed Values": "Classical_Ayurvedic, Standardized_Herbal_Extract, Herbo_Mineral, Comparator, Placebo, Unexposed", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Joined from investigational_products.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "formulation_type", "Description": "Dosage formulation type (nullable -> imputed Missing_Or_None)", "Data Type": "STRING", "Example Value": "Kwatha", "Allowed Values": "Kwatha, Churna, Vati, Ghrita, Avaleha, Capsule, Tablet, Placebo, None", "Mandatory / Optional": "Optional", "Source or Derivation": "Joined from investigational_products.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "actual_dose", "Description": "Administered numeric dose (nullable -> median imputed in pipeline)", "Data Type": "FLOAT", "Example Value": "500.0", "Allowed Values": ">= 0 or NULL", "Mandatory / Optional": "Optional", "Source or Derivation": "patient_treatment_exposure.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "administration_route", "Description": "Route of product administration", "Data Type": "STRING", "Example Value": "Oral", "Allowed Values": "Oral, Oral_Decoction, Unknown, None", "Mandatory / Optional": "Optional", "Source or Derivation": "patient_treatment_exposure.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "frequency", "Description": "Dosing frequency", "Data Type": "STRING", "Example Value": "BID", "Allowed Values": "BID, None", "Mandatory / Optional": "Optional", "Source or Derivation": "patient_treatment_exposure.csv", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "exposure_duration_days", "Description": "Cumulative days exposed bounded strictly by prediction_date", "Data Type": "INT", "Example Value": "96", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "min(pred_date, tx_end) - tx_start", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "prior_dose_modification", "Description": "1 if dose modification occurred <= prediction_date", "Data Type": "INT", "Example Value": "0", "Allowed Values": "0, 1", "Mandatory / Optional": "Mandatory", "Source or Derivation": "patient_treatment_exposure.csv (filtered <= pred_date)", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "prior_treatment_interruption", "Description": "1 if treatment interruption occurred <= prediction_date", "Data Type": "INT", "Example Value": "0", "Allowed Values": "0, 1", "Mandatory / Optional": "Mandatory", "Source or Derivation": "patient_treatment_exposure.csv (filtered <= pred_date)", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "concomitant_medication_count", "Description": "Count of concomitant meds with start_date <= prediction_date", "Data Type": "INT", "Example Value": "2", "Allowed Values": ">= 0", "Mandatory / Optional": "Mandatory", "Source or Derivation": "concomitant_medications.csv (filtered <= pred_date)", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "is_control_or_placebo", "Description": "1 if exposed to Comparator or Placebo arm", "Data Type": "INT", "Example Value": "0", "Allowed Values": "0, 1", "Mandatory / Optional": "Mandatory", "Source or Derivation": "Derived from product_category", "Available at Prediction Time": "Yes", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
        {"Table / Dataset Name": "patient_risk_v3", "Column Name": "future_sae", "Description": "Target Label: 1 if SAE occurs in (prediction_date, snapshot_date]", "Data Type": "INT", "Example Value": "0", "Allowed Values": "0, 1", "Mandatory / Optional": "Target", "Source or Derivation": "Derived from adverse_events_v3.csv", "Available at Prediction Time": "NO (Future Outcome Target)", "Is Synthetic": "Yes", "Clinical Expert Review Required": "Yes"},
    ]
    build_dictionary_workbook("PATIENT_RISK_FEATURE_DICTIONARY.xlsx", "Patient SAE Risk Features", pr_rows)


def build_sample_clinical_records():
    """Build SAMPLE_CLINICAL_RECORDS.xlsx with 25 coherently linked participants across 12 sheets."""
    trials = pd.read_csv(V3_DIR / "trials.csv", low_memory=False)
    sites = pd.read_csv(V3_DIR / "research_sites.csv", low_memory=False)
    participants = pd.read_csv(V3_DIR / "participants.csv", low_memory=False)
    products = pd.read_csv(V3_DIR / "investigational_products.csv", low_memory=False)
    ingredients = pd.read_csv(V3_DIR / "formulation_ingredients.csv", low_memory=False)
    arms = pd.read_csv(V3_DIR / "treatment_arms.csv", low_memory=False)
    exposures = pd.read_csv(V3_DIR / "patient_treatment_exposure.csv", low_memory=False)
    conmeds = pd.read_csv(V3_DIR / "concomitant_medications.csv", low_memory=False)
    visits = pd.read_csv(V3_DIR / "visits.csv", low_memory=False)
    aes = pd.read_csv(V3_DIR / "adverse_events_v3.csv", low_memory=False)
    causality = pd.read_csv(V3_DIR / "causality_assessments.csv", low_memory=False)
    pr_v3 = pd.read_csv(V3_DIR / "patient_risk_v3.csv", low_memory=False)

    # Pick 25 coherent participants from the temporal test set (> 2026-10-16) that have AEs
    pr_test = pr_v3[pd.to_datetime(pr_v3["prediction_date"]) > pd.Timestamp("2026-10-16")].copy()
    ae_pids = set(aes["participant_id"])
    pr_with_ae = pr_test[pr_test["participant_id"].isin(ae_pids)]

    pos_sample = pr_with_ae[pr_with_ae["future_sae"] == 1].head(8)
    neg_sample = pr_with_ae[pr_with_ae["future_sae"] == 0].head(12)
    mod_pids = set(exposures[exposures["dose_modification"].isin(["Dose_Reduced", "Temporarily_Held", "Discontinued"])]["participant_id"])
    mod_sample = pr_test[pr_test["participant_id"].isin(mod_pids) & (~pr_test["participant_id"].isin(set(pos_sample["participant_id"]) | set(neg_sample["participant_id"])))].head(5)

    sample_pr = pd.concat([pos_sample, neg_sample, mod_sample]).drop_duplicates("participant_id").head(25).reset_index(drop=True)
    pids = set(sample_pr["participant_id"])
    tids = set(sample_pr["trial_id"])
    sids = set(sample_pr["site_id"])

    sub_trials = trials[trials["trial_id"].isin(tids)].copy()
    sub_sites = sites[sites["site_id"].isin(sids)].copy()
    sub_parts = participants[participants["participant_id"].isin(pids)].copy()
    sub_arms = arms[arms["trial_id"].isin(tids)].copy()
    sub_exp = exposures[exposures["participant_id"].isin(pids)].copy()
    prod_ids = set(sub_arms["investigational_product_id"]) | set(sub_exp["investigational_product_id"])
    sub_prods = products[products["product_id"].isin(prod_ids)].copy()
    sub_ings = ingredients[ingredients["product_id"].isin(prod_ids)].copy()
    sub_conmeds = conmeds[conmeds["participant_id"].isin(pids)].copy()
    sub_visits = visits[visits["participant_id"].isin(pids)].copy()
    sub_aes = aes[aes["participant_id"].isin(pids)].copy()
    ae_ids = set(sub_aes["adverse_event_id"])
    sub_caus = causality[causality["adverse_event_id"].isin(ae_ids)].copy()

    # Run real v3 predictions + SHAP for these 25 participants
    pred_inputs = sample_pr[["participant_id"] + SAFETY_SIGNAL_V3_FEATURES].rename(columns={"participant_id": "record_id"})
    pred_outputs = predict_safety_signal_v3(pred_inputs, include_explanation=True, top_n_explanations=3)
    pred_df = pd.DataFrame(pred_outputs)
    pred_df["explanation"] = pred_df["explanation"].apply(lambda x: " | ".join(x))
    pred_df = sample_pr[["participant_id", "trial_id", "prediction_date", "outcome_window_end", "future_sae"]].merge(
        pred_df, left_on="participant_id", right_on="record_id", how="left"
    ).rename(columns={"future_sae": "retrospective_actual_future_sae"})

    wb = openpyxl.Workbook()
    wb.remove(wb.active)

    sheets = [
        ("Trials", sub_trials),
        ("Research Sites", sub_sites),
        ("Participants", sub_parts),
        ("Investigational Products", sub_prods),
        ("Formulations and Ingredients", sub_ings),
        ("Treatment Arms", sub_arms),
        ("Patient Treatment Exposure", sub_exp),
        ("Concomitant Medication", sub_conmeds),
        ("Visits", sub_visits),
        ("Adverse Events", sub_aes),
        ("Causality Assessments", sub_caus),
        ("Patient Risk Predictions", pred_df),
    ]
    banner = "SYNTHETIC DEMONSTRATION DATA - NOT REAL PATIENT RECORDS (AyuTrack CTMS v3.0)"
    for name, df in sheets:
        ws = wb.create_sheet(title=name[:31])
        _style_worksheet(ws, df, banner_text=banner)

    wb.save(OUT_DIR / "SAMPLE_CLINICAL_RECORDS.xlsx")
    print(f"Saved {OUT_DIR / 'SAMPLE_CLINICAL_RECORDS.xlsx'} ({len(sample_pr)} participants across 12 sheets)")


def build_case_studies():
    """Build MEDICINE_EXPOSURE_CASE_STUDIES.xlsx, ADVERSE_EVENT_CASE_STUDIES.xlsx, and SAE_RISK_PREDICTION_EXAMPLES.xlsx."""
    products = pd.read_csv(V3_DIR / "investigational_products.csv", low_memory=False)
    ingredients = pd.read_csv(V3_DIR / "formulation_ingredients.csv", low_memory=False)
    exposures = pd.read_csv(V3_DIR / "patient_treatment_exposure.csv", low_memory=False)
    conmeds = pd.read_csv(V3_DIR / "concomitant_medications.csv", low_memory=False)
    aes = pd.read_csv(V3_DIR / "adverse_events_v3.csv", low_memory=False)
    causality = pd.read_csv(V3_DIR / "causality_assessments.csv", low_memory=False)
    pr_v3 = pd.read_csv(V3_DIR / "patient_risk_v3.csv", low_memory=False)

    # 1. MEDICINE_EXPOSURE_CASE_STUDIES.xlsx
    cm_pids = set(conmeds["participant_id"])
    no_mod_mask = exposures["dose_modification"].isna() | (exposures["dose_modification"] == "None")
    exp_single = exposures[no_mod_mask & (~exposures["participant_id"].isin(cm_pids)) & (exposures["actual_dose"].notna()) & (exposures["exposure_status"] != "Unexposed")].iloc[0]
    exp_multi = exposures[(exposures["investigational_product_id"] == "PROD_001") & (exposures["exposure_status"] != "Unexposed")].iloc[0]
    exp_conmed = exposures[(exposures["participant_id"].isin(cm_pids)) & (exposures["exposure_status"] != "Unexposed")].iloc[0]
    exp_mod = exposures[exposures["dose_modification"].isin(["Dose_Reduced", "Temporarily_Held", "Discontinued"])].iloc[0]
    exp_inc = exposures[(exposures["actual_dose"].isna()) | (exposures["route"] == "Unknown")].iloc[0]

    def _ing_str(prod_id):
        sub = ingredients[ingredients["product_id"] == prod_id]
        return "; ".join(f"{r['ingredient_name']} ({r['ingredient_quantity']} {r['quantity_unit']})" for _, r in sub.iterrows())

    def _cm_str(pid):
        sub = conmeds[conmeds["participant_id"] == pid]
        if sub.empty:
            return "None recorded"
        return "; ".join(f"{r['medication_name']} ({r['dose']}, {r['frequency']})" for _, r in sub.iterrows())

    med_cases = pd.DataFrame([
        {
            "Case_ID": "MED_CASE_01",
            "Scenario": "1. Single Investigational Formulation Exposure",
            "Participant_ID": exp_single["participant_id"],
            "Trial_ID": exp_single["trial_id"],
            "Product_ID": exp_single["investigational_product_id"],
            "Formulation_Ingredients": _ing_str(exp_single["investigational_product_id"]),
            "Exposure_Summary": f"Dose={exp_single['actual_dose']} {exp_single['dose_unit']}, Route={exp_single['route']}, Start={exp_single['treatment_start_date']}, Status={exp_single['exposure_status']}",
            "Concomitant_Medications": "None",
            "What_Is_Available": "Complete product ID, formulation type, dose, route, start date, adherence status.",
            "What_Is_Missing": "Treatment end date (ongoing therapy); laboratory plasma levels.",
            "What_System_Can_Infer": "Active exposure duration as of prediction date; arm-level product category.",
            "What_System_Cannot_Infer": "Whether product caused any subsequent symptom; bioavailability or PK profile.",
            "Clinical_Expert_Verification": "Verify whether protocol dosing schedule and route accurately reflect clinical practice.",
        },
        {
            "Case_ID": "MED_CASE_02",
            "Scenario": "2. Polyherbal Formulation with Multiple Ingredients",
            "Participant_ID": exp_multi["participant_id"],
            "Trial_ID": exp_multi["trial_id"],
            "Product_ID": exp_multi["investigational_product_id"],
            "Formulation_Ingredients": _ing_str(exp_multi["investigational_product_id"]),
            "Exposure_Summary": f"Dose={exp_multi['actual_dose']} {exp_multi['dose_unit']}, Route={exp_multi['route']}, Start={exp_multi['treatment_start_date']}",
            "Concomitant_Medications": _cm_str(exp_multi["participant_id"]),
            "What_Is_Available": "Multi-ingredient table linking product PROD_001 to 3 distinct constituent rows with part used and mg quantities.",
            "What_Is_Missing": "Phytochemical standardization marker percentages (e.g., % active alkaloids) and Anupana (adjuvant vehicle).",
            "What_System_Can_Infer": "Distinction between formulation unit and constituent breakdown; presence of active vs excipient constituents.",
            "What_System_Cannot_Infer": "Ingredient-specific toxicity attribution or herb-herb synergistic mechanisms.",
            "Clinical_Expert_Verification": "Confirm essential Ayurveda formulation fields (Anupana, Bhavana, classical text reference, heavy-metal testing).",
        },
        {
            "Case_ID": "MED_CASE_03",
            "Scenario": "3. Participant Receiving Concomitant Medication",
            "Participant_ID": exp_conmed["participant_id"],
            "Trial_ID": exp_conmed["trial_id"],
            "Product_ID": exp_conmed["investigational_product_id"],
            "Formulation_Ingredients": _ing_str(exp_conmed["investigational_product_id"]),
            "Exposure_Summary": f"Dose={exp_conmed['actual_dose']} {exp_conmed['dose_unit']}, Start={exp_conmed['treatment_start_date']}",
            "Concomitant_Medications": _cm_str(exp_conmed["participant_id"]),
            "What_Is_Available": "Structured co-medication names, doses, frequencies, start dates, and clinical indications.",
            "What_Is_Missing": "Concomitant medication end dates for ongoing chronic drugs; CYP450/herb-drug interaction severity.",
            "What_System_Can_Infer": "Exact count of concomitant medications started on or before prediction_date for risk stratification.",
            "What_System_Cannot_Infer": "Pharmacokinetic drug-herb interaction causality without clinical pharmacology review.",
            "Clinical_Expert_Verification": "Review whether co-medication indication and overlapping window indicate confounding safety risk.",
        },
        {
            "Case_ID": "MED_CASE_04",
            "Scenario": "4. Dose Modification or Treatment Interruption",
            "Participant_ID": exp_mod["participant_id"],
            "Trial_ID": exp_mod["trial_id"],
            "Product_ID": exp_mod["investigational_product_id"],
            "Formulation_Ingredients": _ing_str(exp_mod["investigational_product_id"]),
            "Exposure_Summary": f"Mod={exp_mod['dose_modification']}, InterruptionDate={exp_mod['interruption_date']}, ActualDose={exp_mod['actual_dose']} {exp_mod['dose_unit']}, Status={exp_mod['exposure_status']}",
            "Concomitant_Medications": _cm_str(exp_mod["participant_id"]),
            "What_Is_Available": "Modification type, exact interruption_date, modified actual_dose, and exposure_status.",
            "What_Is_Missing": "Free-text clinical justification if not linked to a prior AE action_taken.",
            "What_System_Can_Infer": "Only if interruption_date <= prediction_date is this flagged as a pre-prediction risk factor (zero leakage).",
            "What_System_Cannot_Infer": "Whether modification was investigator-ordered due to toxicity vs patient non-adherence unless AE linked.",
            "Clinical_Expert_Verification": "Verify de-challenge/re-challenge tracking requirements for Ayurveda trial safety monitoring.",
        },
        {
            "Case_ID": "MED_CASE_05",
            "Scenario": "5. Incomplete or Unknown Treatment Exposure Metadata",
            "Participant_ID": exp_inc["participant_id"],
            "Trial_ID": exp_inc["trial_id"],
            "Product_ID": exp_inc["investigational_product_id"],
            "Formulation_Ingredients": _ing_str(exp_inc["investigational_product_id"]),
            "Exposure_Summary": f"ActualDose={exp_inc['actual_dose']}, Route={exp_inc['route']}, Adherence={exp_inc['adherence_status']}, Start={exp_inc['treatment_start_date']}",
            "Concomitant_Medications": _cm_str(exp_inc["participant_id"]),
            "What_Is_Available": "Participant ID, arm linkage, product ID, and start date.",
            "What_Is_Missing": "actual_dose is NULL or administration route is marked 'Unknown'.",
            "What_System_Can_Infer": "Pipeline handles missing dose via training-set median imputation and categorical 'Unknown' level safely without crashing.",
            "What_System_Cannot_Infer": "True administered dose intensity; triggers data-query alert for CRC resolution.",
            "Clinical_Expert_Verification": "Define which exposure fields must be hard-mandatory at EDC entry vs legitimately 'Unknown'.",
        },
    ])
    wb1 = openpyxl.Workbook()
    _style_worksheet(wb1.active, med_cases, banner_text="SYNTHETIC CASE STUDIES — MEDICINE & TREATMENT EXPOSURE (NOT REAL PATIENTS)")
    wb1.active.title = "Medicine Exposure Cases"
    wb1.save(OUT_DIR / "MEDICINE_EXPOSURE_CASE_STUDIES.xlsx")
    print(f"Saved {OUT_DIR / 'MEDICINE_EXPOSURE_CASE_STUDIES.xlsx'}")

    # 2. ADVERSE_EVENT_CASE_STUDIES.xlsx
    merged_ae = aes.merge(causality, on="adverse_event_id", how="left").merge(
        exposures[["exposure_id", "investigational_product_id", "actual_dose", "dose_unit", "treatment_start_date", "exposure_status"]],
        left_on="investigational_product_exposure_id", right_on="exposure_id", how="left"
    )
    ae_cases_list = [
        ("AE_CASE_01", "1. Non-Serious Adverse Event", merged_ae[merged_ae["SAE_indicator"] == False].iloc[0]),
        ("AE_CASE_02", "2. Serious Adverse Event (SAE)", merged_ae[merged_ae["SAE_indicator"] == True].iloc[0]),
        ("AE_CASE_03", "3. Simulated 'Related' Causality", merged_ae[merged_ae["causality_category"] == "Related"].iloc[0]),
        ("AE_CASE_04", "4. Simulated 'Unrelated' Causality", merged_ae[merged_ae["causality_category"] == "Unrelated"].iloc[0]),
        ("AE_CASE_05", "5. Unassessable / Not Yet Assessed Causality", merged_ae[merged_ae["causality_category"].isin(["Unassessable", "Not yet assessed"])].iloc[0]),
    ]
    ae_case_rows = []
    for cid, scen, r in ae_cases_list:
        ae_case_rows.append({
            "Case_ID": cid,
            "Scenario": scen,
            "Adverse_Event_ID": r["adverse_event_id"],
            "Participant_ID": r["participant_id"],
            "Trial_ID": r["trial_id"],
            "Event_Term": r["event_term"],
            "Event_Description": r["event_description"],
            "Onset_Date": r["onset_date"],
            "End_Date": r["end_date"],
            "Severity": r["severity"],
            "Seriousness": r["seriousness"],
            "SAE_Indicator": r["SAE_indicator"],
            "Action_Taken": r["action_taken"],
            "Exposure_ID": r["investigational_product_exposure_id"],
            "Suspected_Product_ID": r["suspected_product_id"],
            "Exposure_Start_Date": r["treatment_start_date"],
            "Simulated_Causality_Category": r["causality_category"],
            "Simulated_Assessment_Method": r["assessment_method"],
            "Assessment_Status": r["assessment_status"],
            "Reporting_Deadline": r["reporting_deadline"],
            "Reporting_Status": r["reporting_status"],
            "Missing_Data_Notes": "Ongoing end_date NULL" if pd.isna(r["end_date"]) else ("No active exposure" if pd.isna(r["investigational_product_exposure_id"]) else "Complete"),
            "Important_Notice": "SIMULATED CAUSALITY EXAMPLE - NOT AN ACTUAL INVESTIGATOR ASSESSMENT",
        })
    wb2 = openpyxl.Workbook()
    _style_worksheet(wb2.active, pd.DataFrame(ae_case_rows), banner_text="SYNTHETIC ADVERSE EVENT & SIMULATED CAUSALITY CASE STUDIES — NOT CLINICAL EVIDENCE")
    wb2.active.title = "Adverse Event Case Studies"
    wb2.save(OUT_DIR / "ADVERSE_EVENT_CASE_STUDIES.xlsx")
    print(f"Saved {OUT_DIR / 'ADVERSE_EVENT_CASE_STUDIES.xlsx'}")

    # 3. SAE_RISK_PREDICTION_EXAMPLES.xlsx
    test_pr = pr_v3[pd.to_datetime(pr_v3["prediction_date"]) > pd.Timestamp("2026-10-16")].copy()
    ex_pos = test_pr[test_pr["future_sae"] == 1].head(5)
    ex_neg = test_pr[test_pr["future_sae"] == 0].head(5)
    ex_df = pd.concat([ex_pos, ex_neg]).reset_index(drop=True)

    pred_inputs = ex_df[["participant_id"] + SAFETY_SIGNAL_V3_FEATURES].rename(columns={"participant_id": "record_id"})
    preds = predict_safety_signal_v3(pred_inputs, include_explanation=True, top_n_explanations=4)

    example_rows = []
    for i, row in ex_df.iterrows():
        p_out = preds[i]
        example_rows.append({
            "Prediction_Timestamp": row["prediction_date"],
            "Participant_ID": row["participant_id"],
            "Trial_ID": row["trial_id"],
            "Historical_Clinical_Info_At_Pred_Date": f"Age={row['age']}, MedHist={row['medical_history_score']}, PriorAE={row['previous_adverse_events']}, PriorSAE={row['previous_serious_events']}, MissedVisits={row['visit_missed_count']}, DaysSinceVisit={row['days_since_last_visit']}",
            "Treatment_Exposure_Known_At_Pred_Date": f"Exposed={row['is_exposed_at_pred_date']}, Cat={row['product_category']}, Form={row['formulation_type']}, Dose={row['actual_dose']}, Duration={row['exposure_duration_days']}d, PriorMod={row['prior_dose_modification']}, ConMedCount={row['concomitant_medication_count']}",
            "Predicted_Probability_Balanced": p_out["predicted_probability"],
            "Predicted_Risk_Score_0_100": p_out["risk_score"],
            "Risk_Category_Heuristic": p_out["risk_category"],
            "SHAP_Feature_Explanation": " | ".join(p_out["explanation"]),
            "Retrospective_Actual_Future_SAE_30d_Outcome_NOT_INPUT": int(row["future_sae"]),
            "Limitations_And_Disclaimer": "Synthetic safety triage estimate only (NOT calibrated clinical probability, NOT diagnosis, NOT causality).",
        })
    wb3 = openpyxl.Workbook()
    _style_worksheet(wb3.active, pd.DataFrame(example_rows), banner_text="SYNTHETIC FUTURE 30-DAY SAE PREDICTION EXAMPLES (HELD-OUT TEMPORAL TEST SET — NOT CLINICAL DIAGNOSIS)")
    wb3.active.title = "SAE Risk Predictions"
    wb3.save(OUT_DIR / "SAE_RISK_PREDICTION_EXAMPLES.xlsx")
    print(f"Saved {OUT_DIR / 'SAE_RISK_PREDICTION_EXAMPLES.xlsx'}")


def build_data_quality_workbook():
    """Build DATA_QUALITY_ISSUES.xlsx combining actual detected findings and representative DQ scenarios."""
    dq_test_cases = pd.read_csv(V3_DIR / "data_quality_test_cases.csv")
    with open(V3_DIR / "validation_report_v3.json", "r", encoding="utf-8") as f:
        val_rep = json.load(f)

    issues_rows = [
        {
            "Issue_ID": "DQ_REP_01",
            "Source_Category": "Actual_Repository_Audit_Finding",
            "Example_Record_ID": "ai_engine/api/main.py:180",
            "Table_Or_File": "FastAPI main.py & participants.csv",
            "Issue_Type": "Missing Medicine Name (Baseline v2.1)",
            "Problem": "v2.1 schema lacked product/medicine names entirely (only binary current_medication_risk); Concomitant meds had 316 synthetic NULL medication_name rows in v3.",
            "Why_It_Matters": "Without medicine names, clinicians cannot interpret herb-drug interactions or product-specific safety signals.",
            "Validation_Rule": "concomitant_medications.medication_name NOT NULL unless explicitly flagged 'Unknown Supplement'; investigational_products.product_name NOT NULL.",
            "Suggested_Resolution": "Enforce mandatory product_name in EDC; quarantine NULL conmed names for CRC data query.",
            "Expert_Input_Required": "Yes — confirm mandatory vs optional medicine naming rules.",
        },
        {
            "Issue_ID": "DQ_REP_02",
            "Source_Category": "Synthetic_Generated_Test_Case",
            "Example_Record_ID": "PROD_008 / ING_PROD_008_02",
            "Table_Or_File": "investigational_products.csv / formulation_ingredients.csv",
            "Issue_Type": "Missing Formulation Details",
            "Problem": "PROD_008 has manufacturer='Unknown', composition_summary='Not provided', and blinded ingredient quantity=NULL.",
            "Why_It_Matters": "In blinded trials, pharmacy metadata may be restricted; missing formulation types limit pharmacovigilance stratification.",
            "Validation_Rule": "Allow 'Unknown'/'Blinded' in blinded trials, require unblinded pharmacy cross-reference key.",
            "Suggested_Resolution": "Use controlled vocabulary 'Blinded_Protocol' or 'Unknown' instead of blank strings.",
            "Expert_Input_Required": "Yes — define blinding vs unblinding requirements for safety officers.",
        },
        {
            "Issue_ID": "DQ_REP_03",
            "Source_Category": "Actual_v3_Validation_Observation",
            "Example_Record_ID": "471 rows in patient_treatment_exposure.csv",
            "Table_Or_File": "patient_treatment_exposure.csv",
            "Issue_Type": "Missing Dose",
            "Problem": "471 exposure rows have actual_dose = NaN while exposure_status is Ongoing/Completed.",
            "Why_It_Matters": "Dose-response safety analysis fails when administered dose is omitted.",
            "Validation_Rule": "actual_dose >= 0 required whenever exposure_status != 'Unexposed'.",
            "Suggested_Resolution": "ML pipeline imputes median safely during inference, while EDC flags CRC query to enter actual_dose.",
            "Expert_Input_Required": "Yes — confirm acceptable dose imputation vs hard rejection.",
        },
        {
            "Issue_ID": "DQ_REP_04",
            "Source_Category": "Actual_v3_Validation_Observation",
            "Example_Record_ID": "366 rows in patient_treatment_exposure.csv",
            "Table_Or_File": "patient_treatment_exposure.csv",
            "Issue_Type": "Missing / Unknown Route",
            "Problem": "366 exposure rows record route = 'Unknown'.",
            "Why_It_Matters": "Topical vs oral decoction vs systemic routes have completely different adverse event profiles.",
            "Validation_Rule": "administration_route must belong to controlled route list; 'Unknown' triggers warning.",
            "Suggested_Resolution": "Default to treatment_arm.administration_route only after CRC confirmation.",
            "Expert_Input_Required": "Yes — validate Ayurveda administration routes list.",
        },
        {
            "Issue_ID": "DQ_REP_05",
            "Source_Category": "Synthetic_Quarantine_Test_Case",
            "Example_Record_ID": "EXP_DQ_INVALID_DATES",
            "Table_Or_File": "data_quality_test_cases.csv",
            "Issue_Type": "Invalid Exposure Dates",
            "Problem": "treatment_end_date (2026-02-01) precedes treatment_start_date (2026-03-10).",
            "Why_It_Matters": "Negative exposure duration corrupts time-at-risk calculations and introduces temporal errors.",
            "Validation_Rule": "treatment_end_date >= treatment_start_date >= enrollment_date.",
            "Suggested_Resolution": "Hard-reject record at API/EDC ingestion until corrected by site coordinator.",
            "Expert_Input_Required": "No — strict chronological rule.",
        },
        {
            "Issue_ID": "DQ_REP_06",
            "Source_Category": "Synthetic_Quarantine_Test_Case",
            "Example_Record_ID": "AE_DQ_MISSING_ONSET",
            "Table_Or_File": "data_quality_test_cases.csv",
            "Issue_Type": "Missing Adverse-Event Onset Date",
            "Problem": "onset_date is NULL for a reported Moderate adverse event.",
            "Why_It_Matters": "Without onset_date, the system cannot determine whether an event occurred before or after prediction_date (leakage risk) or compute SAE 7/15-day deadlines.",
            "Validation_Rule": "adverse_events.onset_date IS NOT NULL and valid calendar date.",
            "Suggested_Resolution": "Require at least partial date or clinical estimate before SAE submission.",
            "Expert_Input_Required": "Yes — policy on partial/imprecise AE onset dates.",
        },
        {
            "Issue_ID": "DQ_REP_07",
            "Source_Category": "Actual_v3_Validation_Observation",
            "Example_Record_ID": "5,068 rows in causality_assessments.csv",
            "Table_Or_File": "causality_assessments.csv",
            "Issue_Type": "Unknown / Pending Causality",
            "Problem": "2,881 rows are 'Not yet assessed' and 2,187 rows are 'Unassessable'.",
            "Why_It_Matters": "Pending causality delays regulatory safety signal reconciliation, though it is legitimate during initial AE intake.",
            "Validation_Rule": "Allow 'Not yet assessed' for <= 7 days post-onset, then escalate SLA warning.",
            "Suggested_Resolution": "Route pending assessments to Principal Investigator / Safety Officer dashboard.",
            "Expert_Input_Required": "Yes — define escalation SLA for causality sign-off.",
        },
        {
            "Issue_ID": "DQ_REP_08",
            "Source_Category": "Synthetic_Quarantine_Test_Case",
            "Example_Record_ID": "AE_DQ_DUPLICATE",
            "Table_Or_File": "data_quality_test_cases.csv",
            "Issue_Type": "Duplicate Event Records",
            "Problem": "Duplicate adverse_event_id submitted twice for same participant, onset_date, and event_term.",
            "Why_It_Matters": "Inflates SAE prevalence counts and distorts prior_adverse_events ML features.",
            "Validation_Rule": "UNIQUE(adverse_event_id) + deduplication alert on (participant_id, onset_date, event_term).",
            "Suggested_Resolution": "Enforce PK uniqueness and prompt coordinator to merge or confirm distinct recurrence.",
            "Expert_Input_Required": "No — standard pharmacovigilance deduplication.",
        },
        {
            "Issue_ID": "DQ_REP_09",
            "Source_Category": "Synthetic_Quarantine_Test_Case",
            "Example_Record_ID": "AE_DQ_ORPHAN_PARTICIPANT",
            "Table_Or_File": "data_quality_test_cases.csv",
            "Issue_Type": "Missing Participant Linkage",
            "Problem": "participant_id 'UNKNOWN_P999' does not exist in participants table.",
            "Why_It_Matters": "Orphan safety events cannot be linked to site, treatment arm, or baseline risk profile.",
            "Validation_Rule": "FOREIGN KEY (participant_id) REFERENCES participants(participant_id).",
            "Suggested_Resolution": "Enforce FK constraints at SQL layer (fixed in db_service.py by removing if_exists='replace').",
            "Expert_Input_Required": "No — strict database referential integrity.",
        },
        {
            "Issue_ID": "DQ_REP_10",
            "Source_Category": "Actual_Repository_Audit_Finding",
            "Example_Record_ID": "db_service.py (pre-v3) & Cross-Trial Check",
            "Table_Or_File": "visits.csv / adverse_events_v3.csv",
            "Issue_Type": "Inconsistent Trial Linkage",
            "Problem": "Child event/visit carries trial_id that disagrees with parent participant's trial_id, or SQLite import dropped FK constraints via replace.",
            "Why_It_Matters": "Assigns safety signals to the wrong protocol and corrupts trial-level Digital Twin KPIs.",
            "Validation_Rule": "Child (participant_id, trial_id) must match parent participants(participant_id, trial_id).",
            "Suggested_Resolution": "Enforced composite cross-table check in validator.py and constraint-safe SQL imports in db_service.py.",
            "Expert_Input_Required": "No — automated integrity enforcement.",
        },
    ]

    wb = openpyxl.Workbook()
    _style_worksheet(wb.active, pd.DataFrame(issues_rows), banner_text="AYUTRACK DATA QUALITY ISSUES — ACTUAL REPOSITORY AUDIT & SYNTHETIC VALIDATION TEST CASES")
    wb.active.title = "Representative DQ Issues"

    ws2 = wb.create_sheet(title="Observed v3 Validation Metrics")
    obs_rows = [{"Metric": k, "Observed_Count": v} for k, v in val_rep.get("realistic_incomplete_counts", {}).items()]
    _style_worksheet(ws2, pd.DataFrame(obs_rows), banner_text="ACTUAL OBSERVED COUNTS FROM validator_v3.py")

    ws3 = wb.create_sheet(title="Quarantine Test Cases CSV")
    _style_worksheet(ws3, dq_test_cases, banner_text="QUARANTINE TEST CASES (synthetic_v3/data_quality_test_cases.csv)")

    wb.save(OUT_DIR / "DATA_QUALITY_ISSUES.xlsx")
    print(f"Saved {OUT_DIR / 'DATA_QUALITY_ISSUES.xlsx'}")


def build_word_documents():
    """Build EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx (Sections A-H) and EXPERT_FEEDBACK_FORM.docx."""
    # 1. EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx
    doc = docx.Document()
    for sec in doc.sections:
        sec.top_margin = Inches(0.75)
        sec.bottom_margin = Inches(0.75)
        sec.left_margin = Inches(0.75)
        sec.right_margin = Inches(0.75)

    t_p = doc.add_paragraph()
    t_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = t_p.add_run("AYUTRACK / AIIA CTMS — CLINICAL EXPERT VALIDATION QUESTIONNAIRE (v3.0)")
    r.bold = True
    r.font.size = Pt(14)
    r.font.color.rgb = RGBColor(31, 78, 121)

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub.add_run("Clinical Trial Workflow, Medicine Exposure, Adverse Events, Causality & Future SAE Risk Assessment\n(No personal or sensitive reviewer details collected; record Reviewer Role only)").italic = True

    role_tbl = doc.add_table(rows=3, cols=2)
    role_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for idx, lbl in enumerate([
        "Reviewer Role (e.g., Principal Investigator / Ayurveda Physician / Pharmacologist / Safety Officer / Biostatistician):",
        "Clinical Domain / Research Experience:",
        "Review Date:",
    ]):
        role_tbl.rows[idx].cells[0].paragraphs[0].add_run(lbl).bold = True
        role_tbl.rows[idx].cells[1].paragraphs[0].add_run("____________________________________")

    doc.add_paragraph()

    sections = [
        ("A. Clinical Trial Workflow", [
            "A1. Does the proposed trial -> product/arm -> participant -> exposure -> visit -> AE -> causality workflow reflect actual clinical trial practice?",
            "A2. Are any important clinical trial entities, roles, or monitoring activities missing?",
        ]),
        ("B. Medicine and Formulation", [
            "B1. Are the proposed medicine and formulation fields (product_category, formulation_type, multi-ingredient composition, batch) sufficient?",
            "B2. Which composition and Ayurveda-specific details are essential (e.g., botanical binomial, part used, classical reference, Anupana, standardization markers)?",
            "B3. Which dose, route, frequency, and duration fields are necessary to interpret patient safety?",
            "B4. How should treatment modifications, de-challenge/re-challenge, and temporary interruptions be represented?",
        ]),
        ("C. Adverse Events", [
            "C1. Are the proposed structured adverse-event fields (onset/end date, severity, seriousness, expectedness, outcome, action taken, hospitalization) adequate?",
            "C2. Which seriousness, severity, outcome, and statutory reporting deadline details (7-day / 15-day / 30-day) are essential?",
            "C3. Are any important pharmacovigilance or MedDRA/Ayurveda-coding safety fields missing?",
        ]),
        ("D. Causality Assessment", [
            "D1. Is the strict separation between adverse-event recording, automated ML risk prediction, and human investigator causality assessment appropriate?",
            "D2. Which causality categories or assessment methods (WHO-UMC, Naranjo, clinical judgment) should be supported?",
            "D3. Which authorized roles should be permitted to enter, modify, and sign off on causality assessments?",
        ]),
        ("E. Patient SAE Risk Prediction", [
            "E1. Are the proposed prediction-time features (demographics, prior AEs/SAEs, visit adherence, product category, dose, duration, prior modifications, concomitant meds) clinically meaningful?",
            "E2. What additional historical clinical or laboratory information is necessary?",
            "E3. Is a 30-day future SAE prediction window clinically appropriate for proactive monitoring, or should another window (e.g., 14 or 60 days) be considered?",
            "E4. What would make a predictive safety alert helpful versus unsafe/misleading in actual clinical practice?",
        ]),
        ("F. Explainability and Usability", [
            "F1. Are the SHAP human-readable explanations understandable to clinicians without a data science background?",
            "F2. What specific information should be displayed alongside a risk alert on a doctor/CRC dashboard?",
            "F3. What workflows would make the Digital Twin and safety dashboard genuinely useful in daily trial operations?",
        ]),
        ("G. Data Quality and Validation", [
            "G1. Which medicine, exposure, and AE fields should be strictly mandatory at data entry?",
            "G2. Which fields can legitimately be 'Unknown' or NULL (e.g., blinded formulation details, ongoing end dates, pending causality)?",
            "G3. What cross-field validation rules should be enforced automatically?",
        ]),
        ("H. Final Expert Assessment", [
            "H1. Overall Clinical Suitability Rating (check one):\n   [  ] Acceptable    [  ] Acceptable with modifications    [  ] Requires major modifications    [  ] Not clinically suitable",
            "H2. Priority Recommendations & Required Modifications Before Pilot Study:",
        ]),
    ]

    for sec_title, qs in sections:
        p = doc.add_paragraph()
        rr = p.add_run(sec_title)
        rr.bold = True
        rr.font.size = Pt(11)
        rr.font.color.rgb = RGBColor(31, 78, 121)
        for q in qs:
            qp = doc.add_paragraph()
            qp.paragraph_format.left_indent = Inches(0.15)
            qp.add_run(q)
            box = doc.add_table(rows=1, cols=1)
            box.alignment = WD_TABLE_ALIGNMENT.CENTER
            box.rows[0].cells[0].paragraphs[0].add_run("Expert Comments / Suggestions:\n\n")

    doc.save(OUT_DIR / "EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx")
    print(f"Saved {OUT_DIR / 'EXPERT_VALIDATION_QUESTIONNAIRE_V3.docx'}")

    # 2. EXPERT_FEEDBACK_FORM.docx
    fdoc = docx.Document()
    ft = fdoc.add_paragraph()
    ft.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = ft.add_run("AYUTRACK / AIIA CTMS — STRUCTURED EXPERT FEEDBACK FORM")
    fr.bold = True
    fr.font.size = Pt(14)
    fr.font.color.rgb = RGBColor(31, 78, 121)

    fsub = fdoc.add_paragraph()
    fsub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fsub.add_run("Record Clinical Expert Review Items, Recommended Schema/Model Changes, Priority, and Approval Status").italic = True

    ftable = fdoc.add_table(rows=9, cols=6)
    ftable.alignment = WD_TABLE_ALIGNMENT.CENTER
    fheaders = ["Item #", "Workbook / Section Reviewed", "Reviewer Role", "Observation / Clinical Feedback", "Priority (High/Med/Low)", "Action & Status"]
    for j, h in enumerate(fheaders):
        ftable.rows[0].cells[j].paragraphs[0].add_run(h).bold = True

    prompts = [
        ("1", "Medicine & Formulation Dict", "", "", "", ""),
        ("2", "Patient Exposure Case Studies", "", "", "", ""),
        ("3", "Adverse Event & Causality Dict", "", "", "", ""),
        ("4", "SAE Risk Prediction Examples", "", "", "", ""),
        ("5", "SHAP Explainability", "", "", "", ""),
        ("6", "Data Quality Issues", "", "", "", ""),
        ("7", "Digital Twin & API", "", "", "", ""),
        ("8", "Overall Assessment", "", "", "", ""),
    ]
    for idx, vals in enumerate(prompts, start=1):
        for j, v in enumerate(vals):
            ftable.rows[idx].cells[j].paragraphs[0].add_run(v)

    fdoc.add_paragraph("\nOverall Sign-off (Role & Date only — no personal identifiers required): _______________________________")
    fdoc.save(OUT_DIR / "EXPERT_FEEDBACK_FORM.docx")
    print(f"Saved {OUT_DIR / 'EXPERT_FEEDBACK_FORM.docx'}")


if __name__ == "__main__":
    build_all_dictionaries()
    build_sample_clinical_records()
    build_case_studies()
    build_data_quality_workbook()
    build_word_documents()
    print("All expert validation workbooks and Word forms built successfully!")
