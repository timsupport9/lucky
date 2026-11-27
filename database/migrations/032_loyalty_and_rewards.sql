-- Migration 032: Loyalty points and rewards
-- UP
CREATE TABLE IF NOT EXISTS loyalty_accounts (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_loyalty_accounts_tenant_status ON loyalty_accounts (tenant_id, status);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_loyalty_transactions_parent FOREIGN KEY (parent_id) REFERENCES loyalty_accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_loyalty_transactions_tenant_parent ON loyalty_transactions (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS loyalty_transactions;
-- DROP TABLE IF EXISTS loyalty_accounts;
