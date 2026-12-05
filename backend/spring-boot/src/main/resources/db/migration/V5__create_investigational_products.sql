CREATE TABLE investigational_products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_code VARCHAR(64) NOT NULL UNIQUE,
    product_name VARCHAR(255) NOT NULL,
    formulation VARCHAR(255),
    formulation_type VARCHAR(100),
    product_type VARCHAR(100) NOT NULL,
    product_category VARCHAR(100) NOT NULL,
    composition_summary TEXT,
    manufacturer VARCHAR(255),
    batch_number VARCHAR(100),
    description TEXT,
    product_status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE formulation_ingredients (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ingredient_code VARCHAR(128) NOT NULL UNIQUE,
    product_id BIGINT NOT NULL,
    ingredient_name VARCHAR(255) NOT NULL,
    botanical_or_chemical_name VARCHAR(255),
    part_used VARCHAR(100),
    ingredient_quantity DECIMAL(10, 3),
    quantity_unit VARCHAR(50),
    is_active_constituent BOOLEAN NOT NULL DEFAULT TRUE,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_ingredients_product FOREIGN KEY (product_id) REFERENCES investigational_products(id) ON DELETE CASCADE
);

CREATE TABLE treatment_arms (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    arm_code VARCHAR(128) NOT NULL UNIQUE,
    trial_id BIGINT NOT NULL,
    arm_name VARCHAR(150) NOT NULL,
    intervention_type VARCHAR(100) NOT NULL,
    product_id BIGINT NOT NULL,
    planned_dose DECIMAL(10, 2),
    dose_unit VARCHAR(50),
    administration_route VARCHAR(100),
    frequency VARCHAR(100),
    planned_duration_days INT,
    is_control_or_comparator BOOLEAN NOT NULL DEFAULT FALSE,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_arms_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE CASCADE,
    CONSTRAINT fk_arms_product FOREIGN KEY (product_id) REFERENCES investigational_products(id) ON DELETE RESTRICT
);

CREATE INDEX idx_products_status ON investigational_products(product_status);
CREATE INDEX idx_products_category ON investigational_products(product_category);
CREATE INDEX idx_ingredients_product ON formulation_ingredients(product_id);
CREATE INDEX idx_arms_trial ON treatment_arms(trial_id);
