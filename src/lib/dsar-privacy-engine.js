'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

class DsarPrivacyEngine {
  constructor() {
    this.userRecords = new Map();
    this.requests = new Map();
  }

  seedUserData(userId, dataBundle = {}) {
    const id = String(userId);
    const current = this.userRecords.get(id) || {
      userId: id,
      profile: { name: 'ExpertHub Member', email: `${id}@experthub.local` },
      enrollments: [],
      consultations: [],
      messages: [],
      preferences: { locale: 'en', marketingOptIn: false },
      anonymized: false
    };
    this.userRecords.set(id, {
      ...current,
      ...dataBundle,
      profile: { ...current.profile, ...(dataBundle.profile || {}) },
      preferences: { ...current.preferences, ...(dataBundle.preferences || {}) }
    });
    return this.userRecords.get(id);
  }

  exportUserData(userId) {
    const id = String(userId);
    if (!id) throw new ValidationError('userId is required');
    const bundle = this.userRecords.get(id) || {
      userId: id,
      profile: { id },
      enrollments: [],
      consultations: [],
      messages: [],
      preferences: {},
      anonymized: false
    };

    const reqId = `dsar_${crypto.randomBytes(8).toString('hex')}`;
    const record = {
      id: reqId,
      userId: id,
      requestType: 'export',
      status: 'completed',
      exportedAt: new Date().toISOString(),
      dataPackage: {
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        subject: bundle
      }
    };
    this.requests.set(reqId, record);
    return record;
  }

  eraseAndAnonymizeUser(userId, { reason = 'user_dsar_erasure' } = {}) {
    const id = String(userId);
    if (!id) throw new ValidationError('userId is required');

    const anonTag = `anon_${crypto.createHash('sha256').update(id).digest('hex').slice(0, 12)}`;
    const existing = this.userRecords.get(id) || { userId: id };

    const anonymizedBundle = {
      userId: id,
      anonymized: true,
      anonymizedAlias: anonTag,
      profile: {
        name: `Anonymized User (${anonTag})`,
        email: `${anonTag}@redacted.experthub.invalid`,
        phone: null,
        bio: null
      },
      enrollments: existing.enrollments || [],
      consultations: (existing.consultations || []).map((c) => ({
        ...c,
        notes: '[REDACTED]'
      })),
      messages: [],
      preferences: { locale: 'en', marketingOptIn: false },
      erasedAt: new Date().toISOString(),
      reason
    };

    this.userRecords.set(id, anonymizedBundle);

    const reqId = `dsar_${crypto.randomBytes(8).toString('hex')}`;
    const record = {
      id: reqId,
      userId: id,
      requestType: 'erasure',
      status: 'completed',
      anonymizedAlias: anonTag,
      completedAt: new Date().toISOString(),
      reason
    };
    this.requests.set(reqId, record);
    return record;
  }

  listRequestsForUser(userId) {
    return Array.from(this.requests.values())
      .filter((r) => String(r.userId) === String(userId))
      .sort((a, b) => (b.completedAt || b.exportedAt || '').localeCompare(a.completedAt || a.exportedAt || ''));
  }
}

const dsarPrivacyEngine = new DsarPrivacyEngine();

module.exports = {
  DsarPrivacyEngine,
  dsarPrivacyEngine
};
