-- Migration 044: Adaptive learning records
-- UP
CREATE TABLE IF NOT EXISTS adaptive_learner_profiles (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_adaptive_learner_profiles_tenant_status ON adaptive_learner_profiles (tenant_id, status);

CREATE TABLE IF NOT EXISTS adaptive_learning_events (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_adaptive_learning_events_parent FOREIGN KEY (parent_id) REFERENCES adaptive_learner_profiles(id) ON DELETE CASCADE
);
CREATE INDEX idx_adaptive_learning_events_tenant_parent ON adaptive_learning_events (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS adaptive_learning_events;
-- DROP TABLE IF EXISTS adaptive_learner_profiles;
