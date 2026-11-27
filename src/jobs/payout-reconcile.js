'use strict';

const logger = require('../lib/logger');

async function runPayoutReconcile({ db = null } = {}) {
  if (!db || typeof db.query !== 'function') {
    logger.debug('payout_reconcile_skipped_no_db');
    return { reconciled: 0 };
  }

  const res = await db.query(
    `UPDATE payment_intents
     SET status = 'expired'
     WHERE status = 'pending' AND created_at < NOW() - INTERVAL '24 hours'`
  ).catch(() => ({ rowCount: 0 }));

  const reconciled = res.rowCount || 0;
  logger.info('payout_reconcile_complete', { expiredPendingIntents: reconciled });
  return { reconciled };
}

module.exports = { runPayoutReconcile };
