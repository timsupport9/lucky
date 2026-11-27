'use strict';

const crypto = require('crypto');
const logger = require('./logger');

class BackgroundJobQueue {
  constructor() {
    this.handlers = new Map();
    this.jobs = [];
    this.processing = false;
    this.stats = { enqueued: 0, completed: 0, failed: 0 };
  }

  register(jobName, handlerFn) {
    this.handlers.set(jobName, handlerFn);
  }

  enqueue(jobName, payload = {}, { maxRetries = 3, delayMs = 0 } = {}) {
    const job = {
      id: crypto.randomUUID(),
      name: jobName,
      payload,
      attempts: 0,
      maxRetries,
      runAt: Date.now() + delayMs,
      createdAt: new Date().toISOString()
    };
    this.jobs.push(job);
    this.stats.enqueued += 1;
    setImmediate(() => this._drain());
    return job.id;
  }

  async _drain() {
    if (this.processing) return;
    this.processing = true;

    try {
      while (this.jobs.length > 0) {
        const now = Date.now();
        const idx = this.jobs.findIndex((j) => j.runAt <= now);
        if (idx === -1) {
          const nextDelay = Math.min(...this.jobs.map((j) => Math.max(50, j.runAt - now)));
          setTimeout(() => this._drain(), nextDelay);
          break;
        }

        const [job] = this.jobs.splice(idx, 1);
        const handler = this.handlers.get(job.name);
        if (!handler) {
          logger.warn('queue_missing_handler', { jobName: job.name, jobId: job.id });
          continue;
        }

        job.attempts += 1;
        try {
          await handler(job.payload, job);
          this.stats.completed += 1;
        } catch (err) {
          logger.error('queue_job_failed', {
            jobId: job.id,
            jobName: job.name,
            attempt: job.attempts,
            error: err.message
          });

          if (job.attempts < job.maxRetries) {
            job.runAt = Date.now() + Math.pow(2, job.attempts) * 1000;
            this.jobs.push(job);
          } else {
            this.stats.failed += 1;
          }
        }
      }
    } finally {
      this.processing = false;
    }
  }

  getStats() {
    return Object.assign({ pending: this.jobs.length }, this.stats);
  }
}

module.exports = new BackgroundJobQueue();
