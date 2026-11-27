'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * ExperimentationService
 * Domain: Archive Ported: Security, Governance & Ops
 * Summary: A/B curriculum & UX experiments, variant assignments, and lift metrics
 * Permissions: experimentation:read, experimentation:write
 */
class ExperimentationService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM experimentation WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
      throw new ValidationError('Invalid payload for experimentation');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'experimentation',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'experimentation.create',
      resourceType: 'experimentation',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('Experimentation record not found');
    return item;
  }
}

module.exports = { ExperimentationService };
