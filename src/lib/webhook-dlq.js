'use strict';

const crypto = require('crypto');

class WebhookDeadLetterQueue {
  constructor({ maxAttempts = 5 } = {}) {
    this.maxAttempts = maxAttempts;
    this.entries = [];
  }

  enqueueFailure({ targetUrl, eventType, payload, errorMessage }) {
    const item = {
      id: `dlq_${crypto.randomBytes(5).toString('hex')}`,
      targetUrl: String(targetUrl || ''),
      eventType: String(eventType || 'event.failed'),
      payload: payload || {},
      attempts: 1,
      lastError: String(errorMessage || 'Delivery failed'),
      status: 'retrying',
      failedAt: new Date().toISOString(),
      nextRetryAt: new Date(Date.now() + 60 * 1000).toISOString()
    };
    this.entries.push(item);
    return item;
  }

  async replayOne(id, deliverFn) {
    const item = this.entries.find((e) => e.id === id);
    if (!item) return null;

    item.attempts += 1;
    try {
      if (typeof deliverFn === 'function') {
        await deliverFn(item);
      }
      item.status = 'delivered';
      item.deliveredAt = new Date().toISOString();
      return { ok: true, item };
    } catch (err) {
      item.lastError = err.message;
      item.status = item.attempts >= this.maxAttempts ? 'dead' : 'retrying';
      return { ok: false, item };
    }
  }

  list(statusFilter = null) {
    return this.entries.filter((e) => !statusFilter || e.status === statusFilter);
  }
}

module.exports = { WebhookDeadLetterQueue, webhookDeadLetterQueue: new WebhookDeadLetterQueue() };
