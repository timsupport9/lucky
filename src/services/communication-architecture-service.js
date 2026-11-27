'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * CommunicationArchitectureService
 * Domain: Archive Ported: Security, Governance & Ops
 * Summary: Domain event subscriptions, reliable delivery channels, and dead-letter replay
 * Permissions: communication-architecture:read, communication-architecture:write
 */
class CommunicationArchitectureService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM communication_architecture WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
        [actor.tenantId || null, limit]
      );
      return Array.isArray(rows) ? rows : (rows.rows || []);
    }
    return Array.from(this.records.values())
      .filter((r) => !actor.tenantId || r.tenantId === actor.tenantId)
      .slice(0, limit);
  }
  async replay(idOrPayload = {}, payload = {}, actor = {}) {
    const targetId = typeof idOrPayload === 'string' ? idOrPayload : (idOrPayload.id || crypto.randomUUID());
    const existing = this.records.get(targetId) || { id: targetId, module: 'communication-architecture', createdAt: new Date().toISOString() };
    const updated = {
      ...existing,
      ...(typeof idOrPayload === 'object' ? idOrPayload : payload),
      lastAction: 'replay',
      updatedBy: actor.id || null,
      updatedAt: new Date().toISOString(),
    };
    this.records.set(targetId, updated);
    await recordAudit({
      action: 'communication-architecture.replay',
      resourceType: 'communication-architecture',
      resourceId: targetId,
      actorId: actor.id || 'system',
    });
    return updated;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('CommunicationArchitecture record not found');
    return item;
  }
}

module.exports = { CommunicationArchitectureService };
