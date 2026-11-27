-- Migration 015: Runtime feature flags & system status history

CREATE TABLE IF NOT EXISTS feature_flags (
  flag_key VARCHAR(128) PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS system_status_events (
  id SERIAL PRIMARY KEY,
  overall VARCHAR(32) NOT NULL DEFAULT 'operational',
  banner_message TEXT,
  components_json TEXT NOT NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
