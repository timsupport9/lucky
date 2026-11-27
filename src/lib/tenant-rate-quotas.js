'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

const TIER_DEFAULTS = {
  starter: { requestsPerMinute: 60, dailyQuota: 10000 },
  standard: { requestsPerMinute: 120, dailyQuota: 50000 },
  enterprise: { requestsPerMinute: 600, dailyQuota: 500000 }
};

class TenantRateQuotaManager {
  constructor() {
    this.quotas = new Map();
  }

  setQuota({
    tenantId,
    tier = 'standard',
    requestsPerMinute = null,
    dailyQuota = null
  }) {
    const tid = String(tenantId || '').trim();
    if (!tid) throw new ValidationError('tenantId is required');
    const cleanTier = String(tier || 'standard').toLowerCase();
    const defaults = TIER_DEFAULTS[cleanTier] || TIER_DEFAULTS.standard;

    const existing = this.quotas.get(tid);
    const record = {
      id: existing ? existing.id : `qt_${crypto.randomBytes(8).toString('hex')}`,
      tenantId: tid,
      tier: cleanTier,
      requestsPerMinute: requestsPerMinute !== null ? Number(requestsPerMinute) : defaults.requestsPerMinute,
      dailyQuota: dailyQuota !== null ? Number(dailyQuota) : defaults.dailyQuota,
      usedToday: existing ? existing.usedToday : 0,
      windowCount: existing ? existing.windowCount : 0,
      updatedAt: new Date().toISOString()
    };

    this.quotas.set(tid, record);
    return record;
  }

  consumeRequest(tenantId, cost = 1) {
    const tid = String(tenantId || '').trim();
    if (!tid) throw new ValidationError('tenantId is required');
    const quota = this.quotas.get(tid) || this.setQuota({ tenantId: tid, tier: 'standard' });
    const units = Math.max(1, Number(cost) || 1);

    const exceededDaily = quota.usedToday + units > quota.dailyQuota;
    const exceededWindow = quota.windowCount + units > quota.requestsPerMinute;

    if (exceededDaily || exceededWindow) {
      return {
        allowed: false,
        reason: exceededDaily ? 'daily_quota_exceeded' : 'rate_limit_exceeded',
        quota
      };
    }

    quota.usedToday += units;
    quota.windowCount += units;
    quota.updatedAt = new Date().toISOString();

    return {
      allowed: true,
      remainingDaily: Math.max(0, quota.dailyQuota - quota.usedToday),
      remainingWindow: Math.max(0, quota.requestsPerMinute - quota.windowCount),
      quota
    };
  }

  resetWindow(tenantId) {
    const quota = this.quotas.get(String(tenantId));
    if (quota) quota.windowCount = 0;
    return quota || null;
  }

  getQuota(tenantId) {
    return this.quotas.get(String(tenantId)) || null;
  }
}

const tenantRateQuotaManager = new TenantRateQuotaManager();

module.exports = {
  TIER_DEFAULTS,
  TenantRateQuotaManager,
  tenantRateQuotaManager
};
