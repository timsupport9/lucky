-- Migration 050: Developer Apps, Feature Experiments, Cost Budgets & Offline Sync
CREATE TABLE IF NOT EXISTS developer_apps (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  owner_user_id VARCHAR(64) NOT NULL,
  name VARCHAR(255) NOT NULL,
  client_id VARCHAR(128) NOT NULL UNIQUE,
  scopes_json JSON NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_experiments (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  experiment_key VARCHAR(128) NOT NULL,
  variants_json JSON NOT NULL,
  allocation_pct INT NOT NULL DEFAULT 100,
  status VARCHAR(32) NOT NULL DEFAULT 'RUNNING',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_experiment_key (tenant_id, experiment_key)
);

CREATE TABLE IF NOT EXISTS offline_sync_states (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  user_id VARCHAR(64) NOT NULL,
  device_id VARCHAR(128) NOT NULL,
  last_sync_version BIGINT NOT NULL DEFAULT 0,
  pending_mutations_json JSON NULL,
  synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_offline_sync_device (user_id, device_id)
);
