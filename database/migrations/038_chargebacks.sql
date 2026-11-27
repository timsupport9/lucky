-- Migration 038: Chargeback records
-- UP
CREATE TABLE IF NOT EXISTS chargeback_cases (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_chargeback_cases_tenant_status ON chargeback_cases (tenant_id, status);

CREATE TABLE IF NOT EXISTS chargeback_evidence (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chargeback_evidence_parent FOREIGN KEY (parent_id) REFERENCES chargeback_cases(id) ON DELETE CASCADE
);
CREATE INDEX idx_chargeback_evidence_tenant_parent ON chargeback_evidence (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS chargeback_evidence;
-- DROP TABLE IF EXISTS chargeback_cases;
