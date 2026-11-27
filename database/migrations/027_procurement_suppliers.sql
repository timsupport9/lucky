-- Migration 027: Procurement and supplier records
-- UP
CREATE TABLE IF NOT EXISTS suppliers (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_suppliers_tenant_status ON suppliers (tenant_id, status);

CREATE TABLE IF NOT EXISTS procurement_requests (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_procurement_requests_parent FOREIGN KEY (parent_id) REFERENCES suppliers(id) ON DELETE CASCADE
);
CREATE INDEX idx_procurement_requests_tenant_parent ON procurement_requests (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS procurement_requests;
-- DROP TABLE IF EXISTS suppliers;
