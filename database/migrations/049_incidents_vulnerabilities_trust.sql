-- Migration 049: Incident Management, Security Vulnerabilities & Digital Trust Scores
CREATE TABLE IF NOT EXISTS incident_records (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  severity VARCHAR(32) NOT NULL DEFAULT 'MEDIUM',
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
  reported_by VARCHAR(64) NULL,
  resolved_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_incidents_status (status)
);

CREATE TABLE IF NOT EXISTS security_vulnerabilities (
  id VARCHAR(64) PRIMARY KEY,
  cve_id VARCHAR(64) NULL,
  package_name VARCHAR(255) NOT NULL,
  severity VARCHAR(32) NOT NULL DEFAULT 'MODERATE',
  status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
  detected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  patched_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS digital_trust_scores (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  subject_type VARCHAR(32) NOT NULL,
  subject_id VARCHAR(64) NOT NULL,
  score INT NOT NULL DEFAULT 50,
  factors_json JSON NULL,
  computed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_digital_trust_subject (tenant_id, subject_type, subject_id)
);
