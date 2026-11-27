-- Migration 006: Developer API keys & rate-limit quota tracking

CREATE TABLE IF NOT EXISTS api_keys (
  id VARCHAR(128) PRIMARY KEY,
  owner_id VARCHAR(128) NOT NULL,
  name VARCHAR(128) NOT NULL,
  prefix VARCHAR(32) NOT NULL,
  secret_hash VARCHAR(128) NOT NULL,
  scopes_json TEXT NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  last_used_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_api_keys_owner_active ON api_keys (owner_id, revoked);
