-- Migration 030: Commission configuration
-- UP
CREATE TABLE IF NOT EXISTS commission_rules (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_commission_rules_tenant_status ON commission_rules (tenant_id, status);

CREATE TABLE IF NOT EXISTS commission_ledger (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_commission_ledger_parent FOREIGN KEY (parent_id) REFERENCES commission_rules(id) ON DELETE CASCADE
);
CREATE INDEX idx_commission_ledger_tenant_parent ON commission_ledger (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS commission_ledger;
-- DROP TABLE IF EXISTS commission_rules;
