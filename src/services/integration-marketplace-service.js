'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * IntegrationMarketplaceService
 * Domain: Archive Ported: Security, Governance & Ops
 * Summary: Verified ecosystem connector catalog, workspace installations, and permissions
 * Permissions: integration-marketplace:read, integration-marketplace:write
 */
class IntegrationMarketplaceService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM integration_marketplace WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
        [actor.tenantId || null, limit]
      );
      return Array.isArray(rows) ? rows : (rows.rows || []);
    }
    return Array.from(this.records.values())
      .filter((r) => !actor.tenantId || r.tenantId === actor.tenantId)
      .slice(0, limit);
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('IntegrationMarketplace record not found');
    return item;
  }
}

module.exports = { IntegrationMarketplaceService };
