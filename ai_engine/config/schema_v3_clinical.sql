-- =====================================================================
-- AyuTrack / AIIA Clinical Trial Management System (CTMS)
-- Version 3.0 Clinical Extension Migration:
--   Investigational Products, Formulations & Ingredients, Treatment Arms,
--   Patient Treatment Exposure, Concomitant Medications, Enhanced Adverse
--   Events, and Separate Causality Assessments.
-- =====================================================================

-- 1. Investigational Products & Ayurveda Formulations
CREATE TABLE IF NOT EXISTS investigational_products (
    product_id VARCHAR(64) PRIMARY KEY,
    product_name VARCHAR(255) NOT NULL,
    formulation_name VARCHAR(255),
    formulation_type VARCHAR(100), -- 'Kwatha', 'Churna', 'Vati', 'Ghrita', 'Capsule', 'Placebo', 'Unknown'
    composition_summary TEXT,
    manufacturer VARCHAR(255),
    product_batch_number VARCHAR(100),
    product_category VARCHAR(100) NOT NULL, -- 'Classical_Ayurvedic', 'Standardized_Herbal_Extract', 'Herbo_Mineral', 'Comparator', 'Placebo'
    product_description TEXT,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Formulation Ingredients (Supports Multi-Ingredient Ayurveda Formulations)
CREATE TABLE IF NOT EXISTS formulation_ingredients (
    ingredient_record_id VARCHAR(128) PRIMARY KEY,
    product_id VARCHAR(64) NOT NULL,
    ingredient_name VARCHAR(255) NOT NULL,
    botanical_or_chemical_name VARCHAR(255),
    part_used VARCHAR(100),
    ingredient_quantity DECIMAL(10, 3),
    quantity_unit VARCHAR(50), -- 'mg', 'g', 'mL', '%', 'Unknown'
    is_active_constituent BOOLEAN DEFAULT TRUE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (product_id) REFERENCES investigational_products(product_id) ON DELETE CASCADE
);

-- 3. Trial Treatment Arms & Interventions
CREATE TABLE IF NOT EXISTS treatment_arms (
    treatment_arm_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    arm_name VARCHAR(150) NOT NULL,
    intervention_type VARCHAR(100) NOT NULL, -- 'Investigational_Product', 'Active_Comparator', 'Placebo', 'Standard_of_Care'
    investigational_product_id VARCHAR(64) NOT NULL,
    planned_dose DECIMAL(10, 2),
    dose_unit VARCHAR(50),
    administration_route VARCHAR(100), -- 'Oral', 'Topical', 'Nasal', 'Decoction', 'Unknown'
    frequency VARCHAR(100), -- 'BID', 'TID', 'OD', 'PRN', 'Unknown'
    planned_duration_days INT,
    control_or_comparator_indicator BOOLEAN DEFAULT FALSE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (investigational_product_id) REFERENCES investigational_products(product_id) ON DELETE RESTRICT
);

-- 4. Patient Treatment Exposure
CREATE TABLE IF NOT EXISTS patient_treatment_exposure (
    exposure_id VARCHAR(128) PRIMARY KEY,
    participant_id VARCHAR(128) NOT NULL,
    trial_id VARCHAR(64) NOT NULL,
    treatment_arm_id VARCHAR(128) NOT NULL,
    investigational_product_id VARCHAR(64) NOT NULL,
    actual_dose DECIMAL(10, 2),
    dose_unit VARCHAR(50),
    frequency VARCHAR(100),
    route VARCHAR(100),
    treatment_start_date DATE,
    treatment_end_date DATE,
    interruption_date DATE,
    dose_modification VARCHAR(100) DEFAULT 'None', -- 'None', 'Dose_Reduced', 'Dose_Increased', 'Temporarily_Held', 'Discontinued', 'Unknown'
    adherence_status VARCHAR(50) DEFAULT 'High', -- 'High', 'Moderate', 'Low', 'Non_Adherent', 'Unknown'
    exposure_status VARCHAR(50) DEFAULT 'Ongoing', -- 'Ongoing', 'Completed', 'Interrupted', 'Discontinued', 'Unexposed', 'Unknown'
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (participant_id) REFERENCES participants(participant_id) ON DELETE CASCADE,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (treatment_arm_id) REFERENCES treatment_arms(treatment_arm_id) ON DELETE RESTRICT,
    FOREIGN KEY (investigational_product_id) REFERENCES investigational_products(product_id) ON DELETE RESTRICT
);

-- 5. Concomitant Medications
CREATE TABLE IF NOT EXISTS concomitant_medications (
    medication_id VARCHAR(128) PRIMARY KEY,
    participant_id VARCHAR(128) NOT NULL,
    trial_id VARCHAR(64) NOT NULL,
    medication_name VARCHAR(255),
    formulation VARCHAR(150),
    dose VARCHAR(100),
    frequency VARCHAR(100),
    route VARCHAR(100),
    start_date DATE,
    end_date DATE,
    indication VARCHAR(255),
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (participant_id) REFERENCES participants(participant_id) ON DELETE CASCADE,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE
);

-- 6. Adverse Event Causality Assessments (Strictly Separate from ML Risk Prediction)
CREATE TABLE IF NOT EXISTS adverse_event_causality_assessments (
    assessment_id VARCHAR(128) PRIMARY KEY,
    adverse_event_id VARCHAR(128) NOT NULL,
    assessed_by_role VARCHAR(100) NOT NULL, -- 'Principal_Investigator', 'Safety_Officer', 'Medical_Monitor', 'Unassigned'
    suspected_product_id VARCHAR(64),
    causality_category VARCHAR(100) NOT NULL, -- 'Related', 'Possibly related', 'Unlikely related', 'Unrelated', 'Unassessable', 'Not yet assessed'
    causality_rationale TEXT,
    assessment_date DATE,
    assessment_method VARCHAR(100), -- 'WHO-UMC', 'Naranjo', 'Clinical_Judgment', 'Pending'
    assessment_status VARCHAR(100) DEFAULT 'Simulated_Draft',
    is_simulated_causality BOOLEAN DEFAULT TRUE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (adverse_event_id) REFERENCES adverse_events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (suspected_product_id) REFERENCES investigational_products(product_id) ON DELETE SET NULL
);

-- Indexes for Clinical & Pharmacovigilance Queries
CREATE INDEX IF NOT EXISTS idx_ingredients_product ON formulation_ingredients(product_id);
CREATE INDEX IF NOT EXISTS idx_arms_trial ON treatment_arms(trial_id);
CREATE INDEX IF NOT EXISTS idx_exposure_participant ON patient_treatment_exposure(participant_id);
CREATE INDEX IF NOT EXISTS idx_exposure_product ON patient_treatment_exposure(investigational_product_id);
CREATE INDEX IF NOT EXISTS idx_conmed_participant ON concomitant_medications(participant_id);
CREATE INDEX IF NOT EXISTS idx_causality_ae ON adverse_event_causality_assessments(adverse_event_id);
