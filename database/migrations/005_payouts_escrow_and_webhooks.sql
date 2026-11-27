-- Migration 005: Payout batches, escrow holds & webhook event log

CREATE TABLE IF NOT EXISTS payout_batches (
  id VARCHAR(128) PRIMARY KEY,
  expert_id VARCHAR(128) NOT NULL,
  method VARCHAR(32) NOT NULL DEFAULT 'mpesa',
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  gross_amount NUMERIC(12, 2) NOT NULL,
  platform_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_amount NUMERIC(12, 2) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending_review',
  approved_by VARCHAR(128),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  disbursed_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_payout_batches_expert_status ON payout_batches (expert_id, status);

CREATE TABLE IF NOT EXISTS escrow_holds (
  id VARCHAR(128) PRIMARY KEY,
  payer_id VARCHAR(128) NOT NULL,
  payee_id VARCHAR(128) NOT NULL,
  amount NUMERIC(12, 2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  reference_type VARCHAR(64) NOT NULL,
  reference_id VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'held',
  release_after TIMESTAMP NOT NULL,
  settled_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_escrow_holds_status_release ON escrow_holds (status, release_after);

CREATE TABLE IF NOT EXISTS webhook_events (
  id VARCHAR(255) PRIMARY KEY,
  provider VARCHAR(32) NOT NULL,
  event_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'processed',
  received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
