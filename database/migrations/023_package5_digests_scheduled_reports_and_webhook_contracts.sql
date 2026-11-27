-- Migration 023: Package 5 — Notification Digest Schedules, Institutional Report Deliveries & Webhook Contract Verifications

CREATE TABLE IF NOT EXISTS notification_digest_preferences (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL UNIQUE,
  frequency VARCHAR(24) NOT NULL DEFAULT 'daily',
  channels_json TEXT NOT NULL,
  quiet_hours_start VARCHAR(8) DEFAULT '22:00',
  quiet_hours_end VARCHAR(8) DEFAULT '06:00',
  last_dispatched_at TIMESTAMP NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_digest_prefs_user ON notification_digest_preferences (user_id);

CREATE TABLE IF NOT EXISTS institutional_scheduled_reports (
  id VARCHAR(128) PRIMARY KEY,
  institution_id VARCHAR(128) NOT NULL,
  report_name VARCHAR(200) NOT NULL,
  cadence VARCHAR(24) NOT NULL DEFAULT 'weekly',
  format VARCHAR(16) NOT NULL DEFAULT 'csv',
  recipients_json TEXT NOT NULL,
  filters_json TEXT,
  last_run_at TIMESTAMP NULL,
  next_run_at TIMESTAMP NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_inst_sched_reports_inst ON institutional_scheduled_reports (institution_id);

CREATE TABLE IF NOT EXISTS webhook_contract_verifications (
  id VARCHAR(128) PRIMARY KEY,
  provider VARCHAR(32) NOT NULL,
  event_type VARCHAR(128) NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT FALSE,
  schema_valid BOOLEAN NOT NULL DEFAULT FALSE,
  idempotency_key VARCHAR(160),
  replay_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_wh_contracts_provider ON webhook_contract_verifications (provider);
