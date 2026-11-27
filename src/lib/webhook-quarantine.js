'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

class WebhookQuarantineEngine {
  constructor() {
    this.entries = new Map();
  }

  quarantineEvent({
    provider,
    eventId = null,
    reason = 'invalid_signature_or_schema',
    payload = {}
  }) {
    if (!provider) throw new ValidationError('provider is required to quarantine webhook');
    const id = `whq_${crypto.randomBytes(8).toString('hex')}`;
    const entry = {
      id,
      provider: String(provider).trim().toLowerCase(),
      eventId: eventId ? String(eventId) : null,
      reason: String(reason),
      payload: payload && typeof payload === 'object' ? payload : { raw: String(payload) },
      status: 'quarantined',
      resolvedBy: null,
      resolvedAt: null,
      quarantinedAt: new Date().toISOString()
    };
    this.entries.set(id, entry);
    return entry;
  }

  resolveEntry(id, { action = 'replay', resolvedBy = 'admin' } = {}) {
    const entry = this.entries.get(String(id));
    if (!entry) throw new NotFoundError('Quarantined webhook entry not found');

    const normalizedAction = String(action).toLowerCase();
    if (!['replay', 'discard'].includes(normalizedAction)) {
      throw new ValidationError('action must be either "replay" or "discard"');
    }

    entry.status = normalizedAction === 'replay' ? 'replayed' : 'discarded';
    entry.resolvedBy = String(resolvedBy);
    entry.resolvedAt = new Date().toISOString();
    return entry;
  }

  listEntries({ status = null, provider = null } = {}) {
    return Array.from(this.entries.values())
      .filter((e) => (!status || e.status === status) && (!provider || e.provider === String(provider).toLowerCase()))
      .sort((a, b) => b.quarantinedAt.localeCompare(a.quarantinedAt));
  }
}

const webhookQuarantineEngine = new WebhookQuarantineEngine();

module.exports = {
  WebhookQuarantineEngine,
  webhookQuarantineEngine
};
