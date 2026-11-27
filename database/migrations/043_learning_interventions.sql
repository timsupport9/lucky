-- Migration 043: Learning interventions
-- UP
CREATE TABLE IF NOT EXISTS learning_intervention_rules (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_learning_intervention_rules_tenant_status ON learning_intervention_rules (tenant_id, status);

CREATE TABLE IF NOT EXISTS learning_interventions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_learning_interventions_parent FOREIGN KEY (parent_id) REFERENCES learning_intervention_rules(id) ON DELETE CASCADE
);
CREATE INDEX idx_learning_interventions_tenant_parent ON learning_interventions (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS learning_interventions;
-- DROP TABLE IF EXISTS learning_intervention_rules;
