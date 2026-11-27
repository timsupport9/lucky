-- Migration 042: Workforce planning
-- UP
CREATE TABLE IF NOT EXISTS workforce_plans (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_workforce_plans_tenant_status ON workforce_plans (tenant_id, status);

CREATE TABLE IF NOT EXISTS workforce_skill_targets (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_workforce_skill_targets_parent FOREIGN KEY (parent_id) REFERENCES workforce_plans(id) ON DELETE CASCADE
);
CREATE INDEX idx_workforce_skill_targets_tenant_parent ON workforce_skill_targets (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS workforce_skill_targets;
-- DROP TABLE IF EXISTS workforce_plans;
