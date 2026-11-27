-- Migration 012: Granular user consent audit history

CREATE TABLE IF NOT EXISTS consent_history (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  purpose VARCHAR(128) NOT NULL,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_consent_history_user ON consent_history (user_id, updated_at);
