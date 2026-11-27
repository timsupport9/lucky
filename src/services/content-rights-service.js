'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * ContentRightsService
 * Domain: Archive Ported: Marketplace, CRM & Content
 * Summary: Course & resource copyright ownership, licenses, and permissions audit
 * Permissions: content-rights:read, content-rights:write
 */
class ContentRightsService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM content_rights WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
        [actor.tenantId || null, limit]
      );
      return Array.isArray(rows) ? rows : (rows.rows || []);
    }
    return Array.from(this.records.values())
      .filter((r) => !actor.tenantId || r.tenantId === actor.tenantId)
      .slice(0, limit);
  }
  async create(payload = {}, actor = {}) {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationError('Invalid payload for content-rights');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'content-rights',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'content-rights.create',
      resourceType: 'content-rights',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('ContentRights record not found');
    return item;
  }
}

module.exports = { ContentRightsService };
