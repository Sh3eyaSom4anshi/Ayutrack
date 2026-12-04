-- =====================================================================
-- AyuTrack / AIIA Clinical Trial Management System (CTMS)
-- Master Relational Database Schema (MySQL 8.0+ / SQLite Compatible)
-- Version: 3.0.0
-- =====================================================================

-- 1. App Users & Role-Based Access Control
CREATE TABLE IF NOT EXISTS app_users (
    user_id VARCHAR(64) PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(50) NOT NULL, -- 'Principal_Investigator', 'CRC', 'Safety_Officer', 'Auditor', 'Sponsor'
    site_id VARCHAR(64),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Persistent Clinical Research Sites
CREATE TABLE IF NOT EXISTS research_sites (
    site_id VARCHAR(64) PRIMARY KEY,
    site_name VARCHAR(255) NOT NULL,
    tier VARCHAR(50) NOT NULL,
    quality_score DECIMAL(4, 3) NOT NULL,
    active_investigators INT DEFAULT 1,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Clinical Trials
CREATE TABLE IF NOT EXISTS clinical_trials (
    trial_id VARCHAR(64) PRIMARY KEY,
    trial_title VARCHAR(255) NOT NULL,
    phase VARCHAR(50) NOT NULL,
    therapeutic_area VARCHAR(100) NOT NULL,
    protocol_code VARCHAR(100),
    sponsor_name VARCHAR(150) DEFAULT 'AIIA Clinical Research Council',
    trial_start_date DATE NOT NULL,
    snapshot_date DATE NOT NULL,
    planned_participants INT NOT NULL,
    enrolled_participants INT DEFAULT 0,
    recruitment_rate DECIMAL(6, 4) DEFAULT 0.0000,
    number_of_sites INT NOT NULL,
    mean_site_activation_delay DECIMAL(6, 2) DEFAULT 0.00,
    protocol_deviations INT DEFAULT 0,
    total_visits INT DEFAULT 0,
    completed_visits INT DEFAULT 0,
    overdue_visits INT DEFAULT 0,
    visit_completion_rate DECIMAL(6, 4) DEFAULT 0.0000,
    adverse_events INT DEFAULT 0,
    trial_delay INT DEFAULT 0,
    recruitment_shortfall INT DEFAULT 0,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Trial-Site Many-to-Many Bridge Table
CREATE TABLE IF NOT EXISTS trial_sites (
    trial_site_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    site_name VARCHAR(255) NOT NULL,
    planned_participants INT NOT NULL,
    site_quality DECIMAL(4, 3) NOT NULL,
    activation_delay_days INT DEFAULT 0,
    protocol_deviations INT DEFAULT 0,
    enrolled_participants INT DEFAULT 0,
    site_status VARCHAR(50) DEFAULT 'Active',
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT
);

-- 5. Participants
CREATE TABLE IF NOT EXISTS participants (
    participant_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    enrollment_date DATE,
    participant_status VARCHAR(50) NOT NULL, -- 'enrolled', 'completed', 'withdrawn', 'screen_failed'
    age INT NOT NULL,
    medical_history_score INT DEFAULT 0,
    current_medication_risk INT DEFAULT 0,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT
);

-- 6. Monitoring Visits
CREATE TABLE IF NOT EXISTS visits (
    visit_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    participant_id VARCHAR(128) NOT NULL,
    visit_number INT NOT NULL,
    planned_visit_date DATE NOT NULL,
    actual_visit_date DATE,
    visit_status VARCHAR(50) NOT NULL, -- 'completed', 'overdue', 'scheduled'
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT,
    FOREIGN KEY (participant_id) REFERENCES participants(participant_id) ON DELETE CASCADE
);

-- 7. Protocol Deviations
CREATE TABLE IF NOT EXISTS protocol_deviations (
    deviation_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    participant_id VARCHAR(128),
    deviation_date DATE NOT NULL,
    deviation_category VARCHAR(100) NOT NULL, -- 'Informed_Consent', 'Visit_Window', 'Investigational_Product', 'Eligibility'
    severity VARCHAR(50) NOT NULL, -- 'Minor', 'Major', 'Critical'
    resolution_status VARCHAR(50) DEFAULT 'Open',
    reported_by VARCHAR(100),
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT
);

-- 8. Adverse Events & Regulatory Deadline Tracking (TrialGuard Alignment + v3 Clinical Fields)
CREATE TABLE IF NOT EXISTS adverse_events (
    event_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    participant_id VARCHAR(128) NOT NULL,
    investigational_product_exposure_id VARCHAR(128),
    event_date DATE NOT NULL,
    end_date DATE,
    event_type VARCHAR(100) NOT NULL,
    event_description TEXT,
    severity VARCHAR(50) NOT NULL, -- 'Mild', 'Moderate', 'Severe'
    seriousness VARCHAR(100), -- 'Non_Serious', 'Hospitalization', 'Life_Threatening', 'Disability', 'Other_Medically_Important'
    expectedness VARCHAR(50), -- 'Expected', 'Unexpected', 'Unknown'
    is_serious BOOLEAN NOT NULL DEFAULT FALSE,
    outcome VARCHAR(100) DEFAULT 'Recovered', -- 'Recovered', 'Recovering', 'Not_Recovered', 'Resolved_with_Sequelae', 'Unknown'
    action_taken VARCHAR(100) DEFAULT 'None', -- 'None', 'Dose_Reduced', 'Drug_Interrupted', 'Drug_Withdrawn', 'Not_Applicable'
    treatment_interruption BOOLEAN DEFAULT FALSE,
    hospitalization_indicator BOOLEAN DEFAULT FALSE,
    reporting_date DATE,
    reporting_deadline DATE,
    reporting_status VARCHAR(50) DEFAULT 'Reported On Time', -- 'Reported On Time', 'Pending Review', 'Overdue Reporting'
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT,
    FOREIGN KEY (participant_id) REFERENCES participants(participant_id) ON DELETE CASCADE
);

-- 9. Compliance Tasks & CRA Monitoring Records
CREATE TABLE IF NOT EXISTS compliance_tasks (
    task_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    task_title VARCHAR(255) NOT NULL,
    task_type VARCHAR(100) NOT NULL, -- 'SDV', 'Query_Resolution', 'Safety_Reporting', 'Consent_Audit'
    due_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'In_Progress', 'Completed', 'Overdue'
    priority VARCHAR(50) DEFAULT 'Medium', -- 'Low', 'Medium', 'High', 'Critical'
    assigned_to VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT
);

-- 10. AI Model Predictions Audit & Log
CREATE TABLE IF NOT EXISTS ai_predictions (
    prediction_id VARCHAR(128) PRIMARY KEY,
    record_id VARCHAR(128) NOT NULL,
    model_name VARCHAR(100) NOT NULL, -- 'trial_delay', 'recruitment_shortfall', 'safety_signal'
    predicted_class INT NOT NULL,
    predicted_probability DECIMAL(6, 4) NOT NULL,
    risk_score DECIMAL(5, 2) NOT NULL,
    risk_category VARCHAR(50) NOT NULL, -- 'Low', 'Medium', 'High'
    top_explanations TEXT,
    inference_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    model_version VARCHAR(50) DEFAULT 'v1.0.0'
);

-- 11. Digital Twin Snapshots & Historical Health Tracking
CREATE TABLE IF NOT EXISTS digital_twin_snapshots (
    snapshot_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    snapshot_day INT NOT NULL, -- Milestone day (30, 60, 90, 120, 150, 180)
    snapshot_date DATE NOT NULL,
    enrolled_participants INT NOT NULL,
    recruitment_velocity DECIMAL(6, 4) NOT NULL,
    overdue_visit_ratio DECIMAL(6, 4) NOT NULL,
    deviation_density DECIMAL(6, 4) NOT NULL,
    safety_signal_count INT NOT NULL,
    trial_health_score DECIMAL(5, 2) NOT NULL, -- 0-100 composite health index
    predicted_delay_risk DECIMAL(5, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE
);

-- 12. Federated Learning Experiments & Client Metrics
CREATE TABLE IF NOT EXISTS federated_experiments (
    experiment_id VARCHAR(128) PRIMARY KEY,
    experiment_name VARCHAR(255) NOT NULL,
    target_task VARCHAR(100) NOT NULL,
    aggregation_strategy VARCHAR(100) DEFAULT 'FedAvg',
    communication_rounds INT NOT NULL,
    participating_clients INT NOT NULL,
    centralized_baseline_auc DECIMAL(6, 4),
    federated_global_auc DECIMAL(6, 4),
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS federated_client_metrics (
    metric_id VARCHAR(128) PRIMARY KEY,
    experiment_id VARCHAR(128) NOT NULL,
    site_id VARCHAR(64) NOT NULL,
    round_number INT NOT NULL,
    local_sample_count INT NOT NULL,
    local_loss DECIMAL(6, 4) NOT NULL,
    local_accuracy DECIMAL(6, 4) NOT NULL,
    FOREIGN KEY (experiment_id) REFERENCES federated_experiments(experiment_id) ON DELETE CASCADE,
    FOREIGN KEY (site_id) REFERENCES research_sites(site_id) ON DELETE RESTRICT
);

-- 13. System Audit Log (21 CFR Part 11 Compliance)
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id VARCHAR(128) PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(128) NOT NULL,
    performed_by VARCHAR(100) NOT NULL,
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for Optimal Query Performance
CREATE INDEX IF NOT EXISTS idx_trial_sites_trial ON trial_sites(trial_id);
CREATE INDEX IF NOT EXISTS idx_trial_sites_site ON trial_sites(site_id);
CREATE INDEX IF NOT EXISTS idx_participants_trial ON participants(trial_id);
CREATE INDEX IF NOT EXISTS idx_participants_site ON participants(site_id);
CREATE INDEX IF NOT EXISTS idx_visits_participant ON visits(participant_id);
CREATE INDEX IF NOT EXISTS idx_visits_status ON visits(visit_status);
CREATE INDEX IF NOT EXISTS idx_events_participant ON adverse_events(participant_id);
CREATE INDEX IF NOT EXISTS idx_events_serious ON adverse_events(is_serious);
CREATE INDEX IF NOT EXISTS idx_twin_trial ON digital_twin_snapshots(trial_id);

-- =====================================================================
-- Version 3.0 Clinical Extension Tables:
--   Investigational Products, Formulation Ingredients, Treatment Arms,
--   Patient Treatment Exposure, Concomitant Medications, Causality
-- =====================================================================

-- 14. Investigational Products & Ayurveda Formulations
CREATE TABLE IF NOT EXISTS investigational_products (
    product_id VARCHAR(64) PRIMARY KEY,
    product_name VARCHAR(255) NOT NULL,
    formulation_name VARCHAR(255),
    formulation_type VARCHAR(100),
    composition_summary TEXT,
    manufacturer VARCHAR(255),
    product_batch_number VARCHAR(100),
    product_category VARCHAR(100) NOT NULL,
    product_description TEXT,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 15. Formulation Ingredients (Multi-ingredient support)
CREATE TABLE IF NOT EXISTS formulation_ingredients (
    ingredient_record_id VARCHAR(128) PRIMARY KEY,
    product_id VARCHAR(64) NOT NULL,
    ingredient_name VARCHAR(255) NOT NULL,
    botanical_or_chemical_name VARCHAR(255),
    part_used VARCHAR(100),
    ingredient_quantity DECIMAL(10, 3),
    quantity_unit VARCHAR(50),
    is_active_constituent BOOLEAN DEFAULT TRUE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (product_id) REFERENCES investigational_products(product_id) ON DELETE CASCADE
);

-- 16. Treatment Arms
CREATE TABLE IF NOT EXISTS treatment_arms (
    treatment_arm_id VARCHAR(128) PRIMARY KEY,
    trial_id VARCHAR(64) NOT NULL,
    arm_name VARCHAR(150) NOT NULL,
    intervention_type VARCHAR(100) NOT NULL,
    investigational_product_id VARCHAR(64) NOT NULL,
    planned_dose DECIMAL(10, 2),
    dose_unit VARCHAR(50),
    administration_route VARCHAR(100),
    frequency VARCHAR(100),
    planned_duration_days INT,
    control_or_comparator_indicator BOOLEAN DEFAULT FALSE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (investigational_product_id) REFERENCES investigational_products(product_id) ON DELETE RESTRICT
);

-- 17. Patient Treatment Exposure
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
    dose_modification VARCHAR(100) DEFAULT 'None',
    adherence_status VARCHAR(50) DEFAULT 'High',
    exposure_status VARCHAR(50) DEFAULT 'Ongoing',
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (participant_id) REFERENCES participants(participant_id) ON DELETE CASCADE,
    FOREIGN KEY (trial_id) REFERENCES clinical_trials(trial_id) ON DELETE CASCADE,
    FOREIGN KEY (treatment_arm_id) REFERENCES treatment_arms(treatment_arm_id) ON DELETE RESTRICT,
    FOREIGN KEY (investigational_product_id) REFERENCES investigational_products(product_id) ON DELETE RESTRICT
);

-- 18. Concomitant Medications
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

-- 19. Adverse Event Causality Assessments
CREATE TABLE IF NOT EXISTS adverse_event_causality_assessments (
    assessment_id VARCHAR(128) PRIMARY KEY,
    adverse_event_id VARCHAR(128) NOT NULL,
    assessed_by_role VARCHAR(100) NOT NULL,
    suspected_product_id VARCHAR(64),
    causality_category VARCHAR(100) NOT NULL,
    causality_rationale TEXT,
    assessment_date DATE,
    assessment_method VARCHAR(100),
    assessment_status VARCHAR(100) DEFAULT 'Simulated_Draft',
    is_simulated_causality BOOLEAN DEFAULT TRUE,
    is_synthetic BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (adverse_event_id) REFERENCES adverse_events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (suspected_product_id) REFERENCES investigational_products(product_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_ingredients_product ON formulation_ingredients(product_id);
CREATE INDEX IF NOT EXISTS idx_arms_trial ON treatment_arms(trial_id);
CREATE INDEX IF NOT EXISTS idx_exposure_participant ON patient_treatment_exposure(participant_id);
CREATE INDEX IF NOT EXISTS idx_exposure_product ON patient_treatment_exposure(investigational_product_id);
CREATE INDEX IF NOT EXISTS idx_conmed_participant ON concomitant_medications(participant_id);
CREATE INDEX IF NOT EXISTS idx_causality_ae ON adverse_event_causality_assessments(adverse_event_id);
