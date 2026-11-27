'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * ApiLifecycleService
 * Domain: Archive Ported: Security, Governance & Ops
 * Summary: API versioning registry, backwards compatibility checks, and deprecation windows
 * Permissions: api-lifecycle:read, api-lifecycle:write
 */
class ApiLifecycleService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM api_lifecycle WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
    if (!item) throw new NotFoundError('ApiLifecycle record not found');
    return item;
  }
}

module.exports = { ApiLifecycleService };
