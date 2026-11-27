-- Migration 037: Business opportunities
-- UP
CREATE TABLE IF NOT EXISTS business_opportunities (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_business_opportunities_tenant_status ON business_opportunities (tenant_id, status);

CREATE TABLE IF NOT EXISTS opportunity_submissions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_opportunity_submissions_parent FOREIGN KEY (parent_id) REFERENCES business_opportunities(id) ON DELETE CASCADE
);
CREATE INDEX idx_opportunity_submissions_tenant_parent ON opportunity_submissions (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS opportunity_submissions;
-- DROP TABLE IF EXISTS business_opportunities;
