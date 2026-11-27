-- Migration 022: Package 4 — Request Correlation/Tracing, Referral Attribution, Course Drip/Prerequisites & Backup Drill Logs

CREATE TABLE IF NOT EXISTS request_trace_spans (
  id VARCHAR(128) PRIMARY KEY,
  trace_id VARCHAR(128) NOT NULL,
  parent_span_id VARCHAR(128),
  route_path VARCHAR(255) NOT NULL,
  method VARCHAR(16) NOT NULL,
  status_code INT NOT NULL DEFAULT 200,
  duration_ms DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  user_id VARCHAR(128),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_trace_spans_trace ON request_trace_spans (trace_id);

CREATE TABLE IF NOT EXISTS referral_attributions (
  id VARCHAR(128) PRIMARY KEY,
  referrer_id VARCHAR(128) NOT NULL,
  referee_id VARCHAR(128) NOT NULL UNIQUE,
  referral_code VARCHAR(64) NOT NULL,
  stage VARCHAR(32) NOT NULL DEFAULT 'signed_up',
  reward_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  reward_status VARCHAR(32) NOT NULL DEFAULT 'pending',
  fraud_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  unlocked_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_referral_attr_referrer ON referral_attributions (referrer_id);

CREATE TABLE IF NOT EXISTS course_drip_rules (
  id VARCHAR(128) PRIMARY KEY,
  course_id VARCHAR(128) NOT NULL,
  module_id VARCHAR(128) NOT NULL,
  prerequisite_module_ids_json TEXT NOT NULL,
  drip_delay_days INT NOT NULL DEFAULT 0,
  release_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_drip_rules_course ON course_drip_rules (course_id);

CREATE TABLE IF NOT EXISTS backup_drill_reports (
  id VARCHAR(128) PRIMARY KEY,
  triggered_by VARCHAR(128) NOT NULL,
  target_scope VARCHAR(64) NOT NULL DEFAULT 'full_platform',
  verified_tables_count INT NOT NULL DEFAULT 0,
  checksum VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'passed',
  notes TEXT,
  executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
