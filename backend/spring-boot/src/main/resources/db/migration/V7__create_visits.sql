CREATE TABLE visits (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    visit_code VARCHAR(128) NOT NULL UNIQUE,
    participant_id BIGINT NOT NULL,
    trial_id BIGINT NOT NULL,
    site_id BIGINT NOT NULL,
    visit_number INT NOT NULL DEFAULT 1,
    visit_type VARCHAR(80) NOT NULL DEFAULT 'FOLLOW_UP',
    scheduled_date DATE NOT NULL,
    actual_date DATE NULL,
    visit_status VARCHAR(40) NOT NULL DEFAULT 'SCHEDULED',
    notes TEXT,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_visits_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
    CONSTRAINT fk_visits_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_visits_site FOREIGN KEY (site_id) REFERENCES research_sites(id) ON DELETE RESTRICT
);

CREATE INDEX idx_visits_participant ON visits(participant_id);
CREATE INDEX idx_visits_trial ON visits(trial_id);
CREATE INDEX idx_visits_status ON visits(visit_status);
