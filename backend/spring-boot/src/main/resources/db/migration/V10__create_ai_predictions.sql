CREATE TABLE ai_predictions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    request_id VARCHAR(100) NOT NULL UNIQUE,
    participant_id BIGINT NULL,
    trial_id BIGINT NULL,
    prediction_type VARCHAR(60) NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    model_version VARCHAR(60),
    prediction_timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    prediction_horizon_days INT NULL,
    predicted_class INT NULL,
    predicted_probability DECIMAL(7, 4) NULL,
    risk_score DECIMAL(6, 2) NULL,
    risk_category VARCHAR(40) NULL,
    actual_output_json LONGTEXT NULL,
    explanation_json LONGTEXT NULL,
    input_snapshot_json LONGTEXT NULL,
    prediction_status VARCHAR(30) NOT NULL,
    error_details TEXT NULL,
    requested_by_user_id BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ai_pred_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE SET NULL,
    CONSTRAINT fk_ai_pred_trial FOREIGN KEY (trial_id) REFERENCES clinical_trials(id) ON DELETE SET NULL,
    CONSTRAINT fk_ai_pred_user FOREIGN KEY (requested_by_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_ai_pred_participant ON ai_predictions(participant_id);
CREATE INDEX idx_ai_pred_trial ON ai_predictions(trial_id);
CREATE INDEX idx_ai_pred_type ON ai_predictions(prediction_type);
CREATE INDEX idx_ai_pred_status ON ai_predictions(prediction_status);
CREATE INDEX idx_ai_pred_ts ON ai_predictions(prediction_timestamp);
