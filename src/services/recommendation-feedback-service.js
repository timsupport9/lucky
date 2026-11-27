'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

class RecommendationFeedbackService {
  constructor({ db = null } = {}) {
    this.db = db;
    this.records = new Map();
  }

  async create(payload = {}, actor = {}) {
    if (!payload || typeof payload !== 'object') throw new ValidationError('Payload object required');
    const id = payload.id || `reco_${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    const record = Object.assign({}, payload, {
      id,
      tenantId: payload.tenantId || 'default',
      status: payload.status || 'active',
      createdBy: actor.id ? String(actor.id) : 'system',
      createdAt: now,
      updatedAt: now
    });
    this.records.set(id, record);
    await recordAudit({ db: this.db, actorId: actor.id || null, actorRole: actor.role || null, action: 'recommendation_feedback.create', entityType: 'recommendation_feedback', entityId: id, after: record });
    return record;
  }

  async getById(id, tenantId = 'default') {
    const rec = this.records.get(String(id));
    if (!rec || (tenantId && rec.tenantId !== tenantId)) throw new NotFoundError('RecommendationFeedbackService record not found');
    return rec;
  }

  async list({ tenantId = 'default', status = null, limit = 50 } = {}) {
    let items = Array.from(this.records.values()).filter((r) => !tenantId || r.tenantId === tenantId);
    if (status) items = items.filter((r) => r.status === status);
    return items.slice(0, Math.min(200, Math.max(1, Number(limit) || 50)));
  }

  async update(id, patch = {}, actor = {}) {
    const existing = await this.getById(id, patch.tenantId || null);
    const before = Object.assign({}, existing);
    const updated = Object.assign(existing, patch, {
      id: existing.id,
      tenantId: existing.tenantId,
      updatedAt: new Date().toISOString()
    });
    this.records.set(updated.id, updated);
    await recordAudit({ db: this.db, actorId: actor.id || null, actorRole: actor.role || null, action: 'recommendation_feedback.update', entityType: 'recommendation_feedback', entityId: updated.id, before, after: updated });
    return updated;
  }
}

module.exports = { RecommendationFeedbackService };
