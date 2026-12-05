CREATE TABLE treatment_exposures (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    exposure_code VARCHAR(128) NOT NULL UNIQUE,
    participant_id BIGINT NOT NULL,
    trial_id BIGINT NOT NULL,
    treatment_arm_id BIGINT NULL,
    product_id BIGINT NOT NULL,
    treatment_arm VARCHAR(150),
    dose DECIMAL(10, 2) NULL,
    dose_unit VARCHAR(50),
    route VARCHAR(100),
    frequency VARCHAR(100),
    start_date DATE NOT NULL,
    end_date DATE NULL,
    interruption_date DATE NULL,
    duration_days INT NULL,
    dose_modification VARCHAR(100) DEFAULT 'None',
    prior_dose_modification BOOLEAN NOT NULL DEFAULT FALSE,
    prior_treatment_interruption BOOLEAN NOT NULL DEFAULT FALSE,
    adherence_status VARCHAR(50) DEFAULT 'High',
    exposure_status VARCHAR(40) NOT NULL DEFAULT 'ONGOING',
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_exposures_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
    CONSTRAINT fk_exposures_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_exposures_arm FOREIGN KEY (treatment_arm_id) REFERENCES treatment_arms(id) ON DELETE SET NULL,
    CONSTRAINT fk_exposures_product FOREIGN KEY (product_id) REFERENCES investigational_products(id) ON DELETE RESTRICT
);

CREATE TABLE concomitant_medications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    medication_code VARCHAR(128) NOT NULL UNIQUE,
    participant_id BIGINT NOT NULL,
    trial_id BIGINT NOT NULL,
    medication_name VARCHAR(255),
    formulation VARCHAR(150),
    dose VARCHAR(100),
    frequency VARCHAR(100),
    route VARCHAR(100),
    start_date DATE NULL,
    end_date DATE NULL,
    indication VARCHAR(255),
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_conmeds_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
    CONSTRAINT fk_conmeds_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE
);

CREATE INDEX idx_exposures_participant ON treatment_exposures(participant_id);
CREATE INDEX idx_exposures_product ON treatment_exposures(product_id);
CREATE INDEX idx_exposures_status ON treatment_exposures(exposure_status);
CREATE INDEX idx_conmeds_participant ON concomitant_medications(participant_id);
