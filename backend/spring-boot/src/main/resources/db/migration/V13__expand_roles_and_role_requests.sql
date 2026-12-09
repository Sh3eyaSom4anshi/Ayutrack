-- Seed additional RBAC roles safely (idempotent across MySQL and H2)
INSERT INTO roles (name, description)
SELECT 'CLINICAL_MONITOR', 'Clinical monitor overseeing assigned sites, monitoring visits, data quality, and protocol deviations'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'CLINICAL_MONITOR');

INSERT INTO roles (name, description)
SELECT 'ETHICS_COMMITTEE', 'Ethics committee member reviewing ethics submissions, consent documents, and protocol amendments'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'ETHICS_COMMITTEE');

INSERT INTO roles (name, description)
SELECT 'PHARMACOVIGILANCE', 'Pharmacovigilance specialist managing adverse events, SAEs, causality, and safety signals'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'PHARMACOVIGILANCE');

INSERT INTO roles (name, description)
SELECT 'REGULATOR', 'Regulator with read-only regulatory oversight, compliance reports, approved docs, and audit trail'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'REGULATOR');

-- Expand user_role_requests to support all 6 self-requestable professional roles and admin review comments
ALTER TABLE user_role_requests
    ADD COLUMN review_comments VARCHAR(500) NULL;

ALTER TABLE user_role_requests
    DROP CONSTRAINT chk_role_request_role;

ALTER TABLE user_role_requests
    ADD CONSTRAINT chk_role_request_role
        CHECK (requested_role IN (
            'INVESTIGATOR',
            'RESEARCH_COORDINATOR',
            'CLINICAL_MONITOR',
            'ETHICS_COMMITTEE',
            'PHARMACOVIGILANCE',
            'REGULATOR'
        ));

-- Record-level trial and site access scopes for assigned users
CREATE TABLE user_access_scopes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    trial_id BIGINT NULL,
    site_id BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_scope_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_scope_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_scope_site FOREIGN KEY (site_id) REFERENCES research_sites(id) ON DELETE CASCADE
);

CREATE INDEX idx_user_scope_user ON user_access_scopes(user_id);
CREATE INDEX idx_user_scope_trial ON user_access_scopes(trial_id);
CREATE INDEX idx_user_scope_site ON user_access_scopes(site_id);
