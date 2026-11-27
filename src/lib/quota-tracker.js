'use strict';

class QuotaTracker {
  constructor() {
    this.buckets = new Map(); // `${tenantKey}:${windowKey}` -> count
  }

  consume({ tenantKey = 'anonymous', windowSeconds = 60, limit = 120, cost = 1 } = {}) {
    const windowBucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const bucketKey = `${tenantKey}:${windowBucket}`;
    const current = this.buckets.get(bucketKey) || 0;
    const nextCount = current + Math.max(1, Number(cost) || 1);
    const allowed = nextCount <= limit;

    if (allowed) {
      this.buckets.set(bucketKey, nextCount);
    }

    const resetAtSeconds = (windowBucket + 1) * windowSeconds;
    const retryAfterSeconds = Math.max(1, resetAtSeconds - Math.floor(Date.now() / 1000));

    return {
      allowed,
      limit,
      used: allowed ? nextCount : current,
      remaining: Math.max(0, limit - (allowed ? nextCount : current)),
      retryAfterSeconds
    };
  }
}

module.exports = { QuotaTracker, quotaTracker: new QuotaTracker() };
