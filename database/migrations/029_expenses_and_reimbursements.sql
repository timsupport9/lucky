-- Migration 029: Expense management
-- UP
CREATE TABLE IF NOT EXISTS expense_claims (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_expense_claims_tenant_status ON expense_claims (tenant_id, status);

CREATE TABLE IF NOT EXISTS expense_reimbursements (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_expense_reimbursements_parent FOREIGN KEY (parent_id) REFERENCES expense_claims(id) ON DELETE CASCADE
);
CREATE INDEX idx_expense_reimbursements_tenant_parent ON expense_reimbursements (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS expense_reimbursements;
-- DROP TABLE IF EXISTS expense_claims;
