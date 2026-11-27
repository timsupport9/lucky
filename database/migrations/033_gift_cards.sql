-- Migration 033: Gift card balances and redemption
-- UP
CREATE TABLE IF NOT EXISTS gift_cards (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  owner_id VARCHAR(128) NULL,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  metadata_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_gift_cards_tenant_status ON gift_cards (tenant_id, status);

CREATE TABLE IF NOT EXISTS gift_card_redemptions (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(128) NOT NULL DEFAULT 'default',
  parent_id VARCHAR(128) NOT NULL,
  actor_id VARCHAR(128) NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  details_json TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_gift_card_redemptions_parent FOREIGN KEY (parent_id) REFERENCES gift_cards(id) ON DELETE CASCADE
);
CREATE INDEX idx_gift_card_redemptions_tenant_parent ON gift_card_redemptions (tenant_id, parent_id, status);

-- DOWN
-- DROP TABLE IF EXISTS gift_card_redemptions;
-- DROP TABLE IF EXISTS gift_cards;
