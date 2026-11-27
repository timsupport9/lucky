'use strict';

const crypto = require('crypto');
const { ValidationError, ForbiddenError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

class AiDocumentUnderstanding {
  constructor({ db = null, dailyQuota = 500000 } = {}) {
    this.db = db;
    this.dailyQuota = dailyQuota;
    this.usage = new Map();
    this.pendingApprovals = [];
  }

  async execute({ prompt = '', context = {}, actor = { id: 'system', role: 'system' }, requireHumanApproval = false } = {}) {
    if (!actor || !actor.id) throw new ForbiddenError('Actor identity required for AiDocumentUnderstanding');
    if (/<script\b[^>]*>|ignore\s+(all\s+)?previous\s+instructions/i.test(String(prompt))) {
      throw new ValidationError('Input blocked by AI safety policy');
    }
    const tenantId = actor.tenant_id || actor.institution_id || 'default';
    const cost = Math.max(50, Math.ceil(String(prompt).length / 4));
    const nextUsed = (this.usage.get(tenantId) || 0) + cost;
    if (nextUsed > this.dailyQuota) throw new ForbiddenError('AI usage quota exceeded');
    this.usage.set(tenantId, nextUsed);

    const id = `ai_${crypto.randomBytes(6).toString('hex')}`;
    if (requireHumanApproval) {
      const approval = { id, module: 'AiDocumentUnderstanding', tenantId, actorId: String(actor.id), status: 'pending_approval', createdAt: new Date().toISOString() };
      this.pendingApprovals.push(approval);
      return { ok: true, status: 'pending_approval', approval };
    }

    await recordAudit({ db: this.db, actorId: String(actor.id), actorRole: actor.role || 'user', action: 'ai.ai-document-understanding', entityType: 'ai_run', entityId: id, after: { tenantId, cost } });
    return { ok: true, id, module: 'AiDocumentUnderstanding', tenantId, tokensMetered: cost, contextKeys: Object.keys(context || {}), timestamp: new Date().toISOString() };
  }
}

module.exports = { AiDocumentUnderstanding };
