-- Migration 016: Certificate signatures & payment disputes

CREATE TABLE IF NOT EXISTS issued_certificates (
  code VARCHAR(64) PRIMARY KEY,
  cert_id VARCHAR(128) NOT NULL,
  recipient_id VARCHAR(128) NOT NULL,
  recipient_name VARCHAR(255),
  program_title VARCHAR(255) NOT NULL,
  score_pct NUMERIC(5, 2) NULL,
  signature_hash VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP NULL,
  revocation_reason TEXT
);

CREATE TABLE IF NOT EXISTS payment_disputes (
  id VARCHAR(128) PRIMARY KEY,
  reference_type VARCHAR(64) NOT NULL,
  reference_id VARCHAR(128) NOT NULL,
  opened_by VARCHAR(128) NOT NULL,
  respondent_id VARCHAR(128),
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  claimed_amount NUMERIC(12, 2) NOT NULL,
  refunded_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_disputes_status_opened ON payment_disputes (status, opened_by);
