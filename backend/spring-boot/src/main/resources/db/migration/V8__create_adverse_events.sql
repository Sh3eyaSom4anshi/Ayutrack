CREATE TABLE adverse_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    event_code VARCHAR(128) NOT NULL UNIQUE,
    participant_id BIGINT NOT NULL,
    trial_id BIGINT NOT NULL,
    site_id BIGINT NOT NULL,
    exposure_id BIGINT NULL,
    event_term VARCHAR(150) NOT NULL,
    event_description TEXT NOT NULL,
    event_date DATE NOT NULL,
    end_date DATE NULL,
    severity VARCHAR(40) NOT NULL,
    seriousness VARCHAR(100) NOT NULL DEFAULT 'NON_SERIOUS',
    is_serious BOOLEAN NOT NULL DEFAULT FALSE,
    expectedness VARCHAR(40) DEFAULT 'Expected',
    outcome VARCHAR(100) NOT NULL DEFAULT 'RECOVERING',
    action_taken VARCHAR(100) DEFAULT 'None',
    treatment_interruption BOOLEAN NOT NULL DEFAULT FALSE,
    hospitalization_indicator BOOLEAN NOT NULL DEFAULT FALSE,
    reporting_date DATE NULL,
    reporting_deadline DATE NULL,
    reporting_status VARCHAR(50) DEFAULT 'Pending Review',
    event_status VARCHAR(40) NOT NULL DEFAULT 'OPEN',
    investigator_id BIGINT NULL,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_ae_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
    CONSTRAINT fk_ae_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_ae_site FOREIGN KEY (site_id) REFERENCES research_sites(id) ON DELETE RESTRICT,
    CONSTRAINT fk_ae_exposure FOREIGN KEY (exposure_id) REFERENCES treatment_exposures(id) ON DELETE SET NULL,
    CONSTRAINT fk_ae_investigator FOREIGN KEY (investigator_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_ae_participant ON adverse_events(participant_id);
CREATE INDEX idx_ae_trial ON adverse_events(trial_id);
CREATE INDEX idx_ae_serious ON adverse_events(is_serious);
CREATE INDEX idx_ae_severity ON adverse_events(severity);
CREATE INDEX idx_ae_status ON adverse_events(event_status);
