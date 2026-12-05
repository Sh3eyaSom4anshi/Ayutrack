CREATE TABLE clinical_trials (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    trial_code VARCHAR(64) NOT NULL UNIQUE,
    trial_title VARCHAR(255) NOT NULL,
    description TEXT,
    phase VARCHAR(50) NOT NULL,
    study_type VARCHAR(100) NOT NULL DEFAULT 'Interventional',
    therapeutic_area VARCHAR(120),
    protocol_number VARCHAR(100) NOT NULL UNIQUE,
    sponsor VARCHAR(180) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    snapshot_date DATE NULL,
    planned_participants INT NOT NULL DEFAULT 0,
    enrolled_participants INT NOT NULL DEFAULT 0,
    recruitment_rate DECIMAL(6, 4) NOT NULL DEFAULT 0.0000,
    number_of_sites INT NOT NULL DEFAULT 0,
    mean_site_activation_delay DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    protocol_deviations INT NOT NULL DEFAULT 0,
    total_visits INT NOT NULL DEFAULT 0,
    completed_visits INT NOT NULL DEFAULT 0,
    overdue_visits INT NOT NULL DEFAULT 0,
    visit_completion_rate DECIMAL(6, 4) NOT NULL DEFAULT 0.0000,
    status VARCHAR(40) NOT NULL DEFAULT 'PLANNED',
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_by_user_id BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_clinical_trials_created_by FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_clinical_trials_status ON clinical_trials(status);
CREATE INDEX idx_clinical_trials_phase ON clinical_trials(phase);
CREATE INDEX idx_clinical_trials_deleted ON clinical_trials(deleted);
