-- Migration 039: Platform-wide configuration
-- UP
CREATE TABLE IF NOT EXISTS platform_configurations (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_platform_configurations_tenant_status ON platform_configurations (tenant_id, status);

CREATE TABLE IF NOT EXISTS platform_config_history (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_platform_config_history_parent FOREIGN KEY (parent_id) REFERENCES platform_configurations(id) ON DELETE CASCADE
);
CREATE INDEX idx_platform_config_history_tenant_parent ON platform_config_history (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS platform_config_history;
-- DROP TABLE IF EXISTS platform_configurations;
