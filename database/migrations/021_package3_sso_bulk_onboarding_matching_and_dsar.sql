-- Migration 021: Package 3 — Institutional SSO, Bulk SIS/CSV Onboarding, Expert Matching & DSAR Privacy Requests

CREATE TABLE IF NOT EXISTS institution_sso_configs (
  id VARCHAR(128) PRIMARY KEY,
  institution_id VARCHAR(128) NOT NULL UNIQUE,
  protocol VARCHAR(16) NOT NULL DEFAULT 'oidc',
  issuer_url VARCHAR(255) NOT NULL,
  client_id VARCHAR(255),
  metadata_url VARCHAR(255),
  allowed_domains_json TEXT NOT NULL,
  auto_provision BOOLEAN NOT NULL DEFAULT TRUE,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_inst_sso_institution ON institution_sso_configs (institution_id);

CREATE TABLE IF NOT EXISTS bulk_onboarding_jobs (
  id VARCHAR(128) PRIMARY KEY,
  institution_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NOT NULL,
  cohort_id VARCHAR(128),
  total_rows INT NOT NULL DEFAULT 0,
  imported_count INT NOT NULL DEFAULT 0,
  failed_count INT NOT NULL DEFAULT 0,
  errors_json TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bulk_onboarding_inst ON bulk_onboarding_jobs (institution_id);

CREATE TABLE IF NOT EXISTS expert_match_profiles (
  id VARCHAR(128) PRIMARY KEY,
  expert_id VARCHAR(128) NOT NULL UNIQUE,
  display_name VARCHAR(160) NOT NULL,
  skills_json TEXT NOT NULL,
  languages_json TEXT NOT NULL,
  hourly_rate DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  rating_avg DECIMAL(4,2) NOT NULL DEFAULT 5.00,
  completed_sessions INT NOT NULL DEFAULT 0,
  available_slots_json TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS search_match_alerts (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  preset_id VARCHAR(128) NOT NULL,
  matched_expert_id VARCHAR(128) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  delivered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_search_alerts_user ON search_match_alerts (user_id);

CREATE TABLE IF NOT EXISTS dsar_privacy_requests (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  request_type VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'completed',
  export_payload_json TEXT,
  anonymized_user_id VARCHAR(128),
  requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_dsar_requests_user ON dsar_privacy_requests (user_id);
