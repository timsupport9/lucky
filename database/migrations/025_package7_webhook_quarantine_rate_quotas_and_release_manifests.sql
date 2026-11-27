-- Migration 025: Package 7 — Webhook Replay Quarantine, Tenant API Rate Quotas & Deployment Release Manifests

CREATE TABLE IF NOT EXISTS webhook_quarantine_entries (
  id VARCHAR(128) PRIMARY KEY,
  provider VARCHAR(32) NOT NULL,
  event_id VARCHAR(160),
  quarantine_reason VARCHAR(128) NOT NULL,
  payload_json TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'quarantined',
  resolved_by VARCHAR(128),
  resolved_at TIMESTAMP NULL,
  quarantined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_wh_quarantine_provider ON webhook_quarantine_entries (provider, status);

CREATE TABLE IF NOT EXISTS tenant_rate_quotas (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL UNIQUE,
  tier VARCHAR(32) NOT NULL DEFAULT 'standard',
  requests_per_minute INT NOT NULL DEFAULT 120,
  daily_quota INT NOT NULL DEFAULT 50000,
  used_today INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_rate_quotas_tenant ON tenant_rate_quotas (tenant_id);

CREATE TABLE IF NOT EXISTS deployment_release_manifests (
  id VARCHAR(128) PRIMARY KEY,
  release_tag VARCHAR(64) NOT NULL UNIQUE,
  environment VARCHAR(32) NOT NULL DEFAULT 'production',
  wiring_version VARCHAR(32) NOT NULL DEFAULT 'v13',
  latest_migration VARCHAR(64) NOT NULL DEFAULT '025',
  artifact_checksum VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'verified',
  created_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
