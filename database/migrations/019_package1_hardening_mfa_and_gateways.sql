-- Migration 019: Package 1 — Multi-Gateway Payment Transactions, Tax Receipts, MFA & Refresh Token Rotation

CREATE TABLE IF NOT EXISTS user_mfa_settings (
  user_id VARCHAR(128) PRIMARY KEY,
  method VARCHAR(32) NOT NULL DEFAULT 'totp',
  secret_encrypted VARCHAR(255) NOT NULL,
  backup_codes_json TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMP NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auth_refresh_tokens (
  id VARCHAR(128) PRIMARY KEY,
  family_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  token_hash VARCHAR(128) NOT NULL,
  device_label VARCHAR(255),
  ip_address VARCHAR(64),
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP NULL,
  replaced_by VARCHAR(128) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON auth_refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON auth_refresh_tokens (family_id);

CREATE TABLE IF NOT EXISTS gateway_transactions (
  id VARCHAR(128) PRIMARY KEY,
  intent_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  provider VARCHAR(32) NOT NULL,
  provider_ref VARCHAR(160),
  amount DECIMAL(14,2) NOT NULL,
  tax_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(14,2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'initiated',
  metadata_json TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_gateway_tx_user ON gateway_transactions (user_id);
CREATE INDEX IF NOT EXISTS idx_gateway_tx_intent ON gateway_transactions (intent_id);

CREATE TABLE IF NOT EXISTS tax_receipts (
  id VARCHAR(128) PRIMARY KEY,
  receipt_number VARCHAR(64) NOT NULL UNIQUE,
  user_id VARCHAR(128) NOT NULL,
  transaction_id VARCHAR(128) NOT NULL,
  jurisdiction VARCHAR(16) NOT NULL DEFAULT 'KE',
  tax_rate DECIMAL(6,4) NOT NULL DEFAULT 0.1600,
  subtotal DECIMAL(14,2) NOT NULL,
  tax_amount DECIMAL(14,2) NOT NULL,
  total_amount DECIMAL(14,2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  line_items_json TEXT NOT NULL,
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tax_receipts_user ON tax_receipts (user_id);

CREATE TABLE IF NOT EXISTS escrow_milestones (
  id VARCHAR(128) PRIMARY KEY,
  escrow_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  due_date TIMESTAMP NULL,
  auto_release_at TIMESTAMP NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'funded',
  released_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_escrow_milestones_escrow ON escrow_milestones (escrow_id);
