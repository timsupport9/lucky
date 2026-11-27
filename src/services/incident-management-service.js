'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

/**
 * IncidentManagementService
 * Domain: Archive Ported: Security, Governance & Ops
 * Summary: Operational incident response, severity timelines, and post-mortem recovery
 * Permissions: incident-management:read, incident-management:write
 */
class IncidentManagementService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async list(filter = {}, actor = {}) {
    const limit = Math.min(Number(filter.limit) || 25, 200);
    if (this.db && typeof this.db.query === 'function') {
      const rows = await this.db.query(
        'SELECT * FROM incident_management WHERE tenant_id = COALESCE(?, tenant_id) ORDER BY created_at DESC LIMIT ?',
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
      throw new ValidationError('Invalid payload for incident-management');
    }
    const id = payload.id || crypto.randomUUID();
    const now = new Date().toISOString();
    const record = {
      id,
      module: 'incident-management',
      tenantId: actor.tenantId || payload.tenantId || 'default',
      createdBy: actor.id || null,
      status: payload.status || 'ACTIVE',
      ...payload,
      createdAt: now,
      updatedAt: now,
    };
    this.records.set(id, record);
    await recordAudit({
      action: 'incident-management.create',
      resourceType: 'incident-management',
      resourceId: id,
      actorId: actor.id || 'system',
    });
    return record;
  }

  async getById(id) {
    const item = this.records.get(id);
    if (!item) throw new NotFoundError('IncidentManagement record not found');
    return item;
  }
}

module.exports = { IncidentManagementService };
