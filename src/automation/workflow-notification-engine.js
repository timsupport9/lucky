'use strict';

const crypto = require('crypto');
const { ValidationError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

class WorkflowNotificationEngine {
  constructor({ db = null, maxRetries = 3 } = {}) {
    this.db = db;
    this.maxRetries = maxRetries;
    this.executions = new Map();
  }

  async run({ workflowId = 'workflow-notification-engine', payload = {}, actor = { id: 'system', role: 'system' }, requireApproval = false } = {}) {
    if (!workflowId) throw new ValidationError('workflowId is required');
    const id = `wf_${crypto.randomBytes(6).toString('hex')}`;
    const status = requireApproval ? 'pending_approval' : 'completed';
    const record = { id, engine: 'WorkflowNotificationEngine', workflowId, status, payload, attempts: 1, ranAt: new Date().toISOString() };
    this.executions.set(id, record);
    await recordAudit({ db: this.db, actorId: String(actor.id || 'system'), actorRole: actor.role || 'system', action: 'automation.workflow-notification-engine', entityType: 'workflow', entityId: id, after: record });
    return record;
  }
}

module.exports = { WorkflowNotificationEngine };
