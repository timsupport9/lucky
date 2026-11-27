'use strict';

const crypto = require('crypto');

const QUEUE_NAMES = Object.freeze({
  PAYMENTS: 'payments-reconciliation',
  CERTIFICATES: 'certificates-batch',
  NOTIFICATIONS: 'notifications-dispatch',
  BI_SNAPSHOTS: 'bi-snapshots',
  MEDIA: 'media-processing',
  SECURITY: 'vulnerability-scans',
  DEAD_LETTER: 'dead-letter-replay',
});

class JobDispatcher {
  constructor({ handlers = {} } = {}) {
    this.handlers = new Map(Object.entries(handlers));
    this.deadLetters = [];
  }

  register(queueName, handlerFn) {
    this.handlers.set(queueName, handlerFn);
  }

  async dispatch(queueName, payload = {}) {
    const jobId = crypto.randomUUID();
    const handler = this.handlers.get(queueName);
    if (!handler) {
      const entry = { jobId, queueName, payload, reason: 'NO_HANDLER', failedAt: new Date().toISOString() };
      this.deadLetters.push(entry);
      return { queued: false, deadLettered: true, jobId };
    }
    try {
      const result = await handler(payload);
      return { queued: true, jobId, result };
    } catch (err) {
      this.deadLetters.push({
        jobId,
        queueName,
        payload,
        reason: err.message,
        failedAt: new Date().toISOString(),
      });
      throw err;
    }
  }
}

module.exports = { QUEUE_NAMES, JobDispatcher };
