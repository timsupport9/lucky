-- Migration 031: Affiliate relationships
-- UP
CREATE TABLE IF NOT EXISTS affiliate_partners (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_affiliate_partners_tenant_status ON affiliate_partners (tenant_id, status);

CREATE TABLE IF NOT EXISTS affiliate_conversions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_affiliate_conversions_parent FOREIGN KEY (parent_id) REFERENCES affiliate_partners(id) ON DELETE CASCADE
);
CREATE INDEX idx_affiliate_conversions_tenant_parent ON affiliate_conversions (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS affiliate_conversions;
-- DROP TABLE IF EXISTS affiliate_partners;
