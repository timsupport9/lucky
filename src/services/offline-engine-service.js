'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * OfflineEngineService
 * Domain: Archive Ported: Learning, Labs & Intelligence
 * Summary: Offline learning bundle manifests, device sync state, and conflict resolution
 * Permissions: offline-engine:read, offline-engine:write
 */
class OfflineEngineService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM offline_engine WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
      throw new ValidationError('Invalid payload for offline-engine');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'offline-engine',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'offline-engine.create',
      resourceType: 'offline-engine',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }
  async bundle(actor = {}) {
    const items = await this.list({ limit: 100 }, actor);
    return {
      tenantId: actor.tenantId || 'default',
      generatedAt: new Date().toISOString(),
      version: Date.now(),
      items,
    };
  }
  async resolve(idOrPayload = {}, payload = {}, actor = {}) {
    const targetId = typeof idOrPayload === 'string' ? idOrPayload : (idOrPayload.id || crypto.randomUUID());
    const existing = this.records.get(targetId) || { id: targetId, module: 'offline-engine', createdAt: new Date().toISOString() };
    const updated = {
      ...existing,
      ...(typeof idOrPayload === 'object' ? idOrPayload : payload),
      lastAction: 'resolve',
      updatedBy: actor.id || null,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(targetId, updated);
    await recordAudit({
      action: 'offline-engine.resolve',
      resourceType: 'offline-engine',
      resourceId: targetId,
      actorId: actor.id || 'system',
    });
    return updated;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('OfflineEngine record not found');
    return item;
  }
}

module.exports = { OfflineEngineService };
