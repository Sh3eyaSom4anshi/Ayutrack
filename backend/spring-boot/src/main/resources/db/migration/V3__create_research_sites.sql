CREATE TABLE research_sites (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    site_code VARCHAR(64) NOT NULL UNIQUE,
    site_name VARCHAR(255) NOT NULL,
    tier VARCHAR(50) DEFAULT 'Tier-1',
    quality_score DECIMAL(5, 3) DEFAULT 0.850,
    active_investigators INT NOT NULL DEFAULT 1,
    address VARCHAR(500),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) NOT NULL DEFAULT 'India',
    principal_investigator VARCHAR(150),
    contact_email VARCHAR(150),
    contact_phone VARCHAR(50),
    site_status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE trial_sites (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    trial_id BIGINT NOT NULL,
    site_id BIGINT NOT NULL,
    planned_participants INT NOT NULL DEFAULT 0,
    enrolled_participants INT NOT NULL DEFAULT 0,
    site_quality DECIMAL(5, 3) DEFAULT 0.850,
    activation_delay_days INT NOT NULL DEFAULT 0,
    protocol_deviations INT NOT NULL DEFAULT 0,
    site_status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    activation_date DATE NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_trial_site UNIQUE (trial_id, site_id),
    CONSTRAINT fk_trial_sites_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_trial_sites_site FOREIGN KEY (site_id) REFERENCES research_sites(id) ON DELETE RESTRICT
);

CREATE INDEX idx_research_sites_status ON research_sites(site_status);
CREATE INDEX idx_trial_sites_trial ON trial_sites(trial_id);
CREATE INDEX idx_trial_sites_site ON trial_sites(site_id);
