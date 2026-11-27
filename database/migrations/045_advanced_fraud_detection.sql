-- Migration 045: Fraud detection records
-- UP
CREATE TABLE IF NOT EXISTS fraud_risk_assessments (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_fraud_risk_assessments_tenant_status ON fraud_risk_assessments (tenant_id, status);

CREATE TABLE IF NOT EXISTS fraud_blocklist_entries (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fraud_blocklist_entries_parent FOREIGN KEY (parent_id) REFERENCES fraud_risk_assessments(id) ON DELETE CASCADE
);
CREATE INDEX idx_fraud_blocklist_entries_tenant_parent ON fraud_blocklist_entries (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS fraud_blocklist_entries;
-- DROP TABLE IF EXISTS fraud_risk_assessments;
