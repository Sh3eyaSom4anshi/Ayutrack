CREATE TABLE participants (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    participant_code VARCHAR(128) NOT NULL UNIQUE,
    trial_id BIGINT NOT NULL,
    site_id BIGINT NOT NULL,
    enrollment_date DATE NULL,
    enrollment_status VARCHAR(50) NOT NULL DEFAULT 'ENROLLED',
    age INT NOT NULL,
    sex VARCHAR(20) NULL,
    medical_history_score INT NOT NULL DEFAULT 0,
    current_medication_risk INT NOT NULL DEFAULT 0,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_participants_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_participants_site FOREIGN KEY (site_id) REFERENCES research_sites(id) ON DELETE RESTRICT
);

CREATE INDEX idx_participants_trial ON participants(trial_id);
CREATE INDEX idx_participants_site ON participants(site_id);
CREATE INDEX idx_participants_status ON participants(enrollment_status);
