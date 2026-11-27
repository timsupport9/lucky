'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * ExaminationIntegrityService
 * Domain: Archive Ported: Learning, Labs & Intelligence
 * Summary: Exam proctoring telemetry, integrity risk scoring, and session controls
 * Permissions: examination-integrity:read, examination-integrity:write
 */
class ExaminationIntegrityService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM examination_integrity WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
      throw new ValidationError('Invalid payload for examination-integrity');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'examination-integrity',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'examination-integrity.create',
      resourceType: 'examination-integrity',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }
  async flag(idOrPayload = {}, payload = {}, actor = {}) {
    const targetId = typeof idOrPayload === 'string' ? idOrPayload : (idOrPayload.id || crypto.randomUUID());
    const existing = this.records.get(targetId) || { id: targetId, module: 'examination-integrity', createdAt: new Date().toISOString() };
    const updated = {
      ...existing,
      ...(typeof idOrPayload === 'object' ? idOrPayload : payload),
      lastAction: 'flag',
      updatedBy: actor.id || null,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(targetId, updated);
    await recordAudit({
      action: 'examination-integrity.flag',
      resourceType: 'examination-integrity',
      resourceId: targetId,
      actorId: actor.id || 'system',
    });
    return updated;
  }
  async complete(idOrPayload = {}, payload = {}, actor = {}) {
    const targetId = typeof idOrPayload === 'string' ? idOrPayload : (idOrPayload.id || crypto.randomUUID());
    const existing = this.records.get(targetId) || { id: targetId, module: 'examination-integrity', createdAt: new Date().toISOString() };
    const updated = {
      ...existing,
      ...(typeof idOrPayload === 'object' ? idOrPayload : payload),
      lastAction: 'complete',
      updatedBy: actor.id || null,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(targetId, updated);
    await recordAudit({
      action: 'examination-integrity.complete',
      resourceType: 'examination-integrity',
      resourceId: targetId,
      actorId: actor.id || 'system',
    });
    return updated;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('ExaminationIntegrity record not found');
    return item;
  }
}

module.exports = { ExaminationIntegrityService };
