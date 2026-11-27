'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * VirtualLaboratoriesService
 * Domain: Archive Ported: Learning, Labs & Intelligence
 * Summary: Interactive virtual laboratory sandboxes and practical submissions
 * Permissions: virtual-laboratories:read, virtual-laboratories:write
 */
class VirtualLaboratoriesService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM virtual_laboratories WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
      throw new ValidationError('Invalid payload for virtual-laboratories');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'virtual-laboratories',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'virtual-laboratories.create',
      resourceType: 'virtual-laboratories',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('VirtualLaboratories record not found');
    return item;
  }
}

module.exports = { VirtualLaboratoriesService };
