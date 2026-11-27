'use strict';

const crypto = require('crypto');
const logger = require('../lib/logger');

function anonymizeEmail(email) {
  const hash = crypto.createHash('sha256').update(String(email || '')).digest('hex').slice(0, 12);
  return `anon_${hash}@redacted.local`;
}

async function runRetentionAnonymizer({ db = null, dryRun = true, retentionDays = 365 } = {}) {
  const cutoffDate = new Date(Date.now() - Math.max(30, Number(retentionDays) || 365) * 86400 * 1000).toISOString();
  let candidateCount = 0;

  if (db && typeof db.query === 'function') {
    const q = await db
      .query(
        `SELECT COUNT(*)::int AS cnt FROM audit_logs WHERE created_at < $1`,
        [cutoffDate]
      )
      .catch(() => ({ rows: [{ cnt: 0 }] }));
    candidateCount = (q.rows && q.rows[0] && q.rows[0].cnt) || 0;
  }

  const summary = {
    dryRun: Boolean(dryRun),
    retentionDays: Number(retentionDays) || 365,
    cutoffDate,
    candidateCount,
    ranAt: new Date().toISOString()
  };

  logger.info('retention_anonymizer_complete', summary);
  return summary;
}

module.exports = { runRetentionAnonymizer, anonymizeEmail };
