-- Migration 041: Recommendation feedback
-- UP
CREATE TABLE IF NOT EXISTS recommendation_feedback (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_recommendation_feedback_tenant_status ON recommendation_feedback (tenant_id, status);

CREATE TABLE IF NOT EXISTS recommendation_model_weights (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recommendation_model_weights_parent FOREIGN KEY (parent_id) REFERENCES recommendation_feedback(id) ON DELETE CASCADE
);
CREATE INDEX idx_recommendation_model_weights_tenant_parent ON recommendation_model_weights (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS recommendation_model_weights;
-- DROP TABLE IF EXISTS recommendation_feedback;
