CREATE TABLE causality_assessments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    assessment_code VARCHAR(128) NOT NULL UNIQUE,
    adverse_event_id BIGINT NOT NULL,
    investigator_id BIGINT NULL,
    assessed_by_role VARCHAR(100) NOT NULL DEFAULT 'INVESTIGATOR',
    suspected_product_id BIGINT NULL,
    assessment_date DATE NOT NULL,
    assessment_method VARCHAR(80) NOT NULL,
    assessment_outcome VARCHAR(80) NOT NULL,
    assessment_status VARCHAR(60) NOT NULL DEFAULT 'FINAL',
    assessment_notes TEXT,
    is_simulated_causality BOOLEAN NOT NULL DEFAULT FALSE,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_causality_ae FOREIGN KEY (adverse_event_id) REFERENCES adverse_events(id) ON DELETE CASCADE,
    CONSTRAINT fk_causality_investigator FOREIGN KEY (investigator_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_causality_product FOREIGN KEY (suspected_product_id) REFERENCES investigational_products(id) ON DELETE SET NULL
);

CREATE INDEX idx_causality_ae ON causality_assessments(adverse_event_id);
CREATE INDEX idx_causality_outcome ON causality_assessments(assessment_outcome);
