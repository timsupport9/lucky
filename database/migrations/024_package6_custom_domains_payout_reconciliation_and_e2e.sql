-- Migration 024: Package 6 — Multi-Tenant Custom Domains, Payout Reconciliation Ledger & E2E Smoke Verification Logs

CREATE TABLE IF NOT EXISTS tenant_custom_domains (
  id VARCHAR(128) PRIMARY KEY,
  institution_id VARCHAR(128) NOT NULL,
  hostname VARCHAR(255) NOT NULL UNIQUE,
  verification_token VARCHAR(128) NOT NULL,
  ssl_status VARCHAR(32) NOT NULL DEFAULT 'pending_dns',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tenant_domains_inst ON tenant_custom_domains (institution_id);

CREATE TABLE IF NOT EXISTS payout_reconciliation_runs (
  id VARCHAR(128) PRIMARY KEY,
  run_by VARCHAR(128) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  expected_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  settled_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  variance_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  matched_count INT NOT NULL DEFAULT 0,
  discrepancy_count INT NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'balanced',
  executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS e2e_smoke_runs (
  id VARCHAR(128) PRIMARY KEY,
  suite_name VARCHAR(128) NOT NULL,
  total_checks INT NOT NULL DEFAULT 0,
  passed_checks INT NOT NULL DEFAULT 0,
  failed_checks INT NOT NULL DEFAULT 0,
  duration_ms INT NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'passed',
  executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
