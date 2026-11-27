-- Migration 048: Research Projects, Content Rights & Intellectual Property
CREATE TABLE IF NOT EXISTS research_projects (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  institution_id VARCHAR(64) NULL,
  lead_researcher_id VARCHAR(64) NOT NULL,
  title VARCHAR(255) NOT NULL,
  abstract TEXT NULL,
  grant_code VARCHAR(64) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_research_tenant (tenant_id)
);

CREATE TABLE IF NOT EXISTS content_rights_registry (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  resource_id VARCHAR(64) NOT NULL,
  owner_user_id VARCHAR(64) NOT NULL,
  license_type VARCHAR(64) NOT NULL DEFAULT 'PROPRIETARY',
  territory VARCHAR(64) NOT NULL DEFAULT 'GLOBAL',
  expires_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_content_rights_resource (resource_id)
);
