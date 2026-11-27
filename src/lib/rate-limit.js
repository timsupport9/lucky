'use strict';

const { RateLimitError } = require('./errors');

class MemoryRateLimiter {
  constructor({ windowMs = 60000, max = 60, keyPrefix = 'rl' } = {}) {
    this.windowMs = windowMs;
    this.max = max;
    this.keyPrefix = keyPrefix;
    this.hits = new Map();

    this.cleanupTimer = setInterval(() => this.prune(), Math.max(30000, windowMs));
    if (this.cleanupTimer.unref) this.cleanupTimer.unref();
  }

  prune() {
    const now = Date.now();
    for (const [k, entry] of this.hits.entries()) {
      if (now > entry.resetAt) {
        this.hits.delete(k);
      }
    }
  }

  consume(identifier) {
    const key = `${this.keyPrefix}:${identifier}`;
    const now = Date.now();
    let entry = this.hits.get(key);

    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + this.windowMs };
      this.hits.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, this.max - entry.count);
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    return {
      allowed: entry.count <= this.max,
      limit: this.max,
      remaining,
      resetAt: entry.resetAt,
      retryAfterSeconds
    };
  }

  middleware(keyFn = null) {
    return (req, res, next) => {
      const id =
        typeof keyFn === 'function'
          ? keyFn(req)
          : (req.user && req.user.id ? `u:${req.user.id}` : `ip:${req.ip || 'unknown'}`);

      const result = this.consume(id);
      res.setHeader('X-RateLimit-Limit', String(result.limit));
      res.setHeader('X-RateLimit-Remaining', String(result.remaining));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil(result.resetAt / 1000)));

      if (!result.allowed) {
        return next(new RateLimitError('Too many requests. Please slow down.', result.retryAfterSeconds));
      }
      return next();
    };
  }
}

const limiters = {
  auth: new MemoryRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, keyPrefix: 'auth' }),
  financial: new MemoryRateLimiter({ windowMs: 60 * 1000, max: 15, keyPrefix: 'fin' }),
  uploads: new MemoryRateLimiter({ windowMs: 60 * 1000, max: 12, keyPrefix: 'upl' }),
  search: new MemoryRateLimiter({ windowMs: 60 * 1000, max: 90, keyPrefix: 'srch' }),
  general: new MemoryRateLimiter({ windowMs: 60 * 1000, max: 180, keyPrefix: 'gen' })
};

module.exports = {
  MemoryRateLimiter,
  limiters
};
