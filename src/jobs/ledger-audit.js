'use strict';

const logger = require('../lib/logger');

async function runLedgerAudit({ db = null, escrowLedger = null } = {}) {
  let activeHolds = 0;
  let heldAmount = 0;

  if (escrowLedger && escrowLedger.holds instanceof Map) {
    for (const h of escrowLedger.holds.values()) {
      if (h.status === 'held') {
        activeHolds += 1;
        heldAmount += Number(h.amount || 0);
      }
    }
  }

  let dbStaleIntents = 0;
  if (db && typeof db.query === 'function') {
    const r = await db.query(
      `SELECT COUNT(*)::int AS cnt FROM payment_intents WHERE status = 'pending' AND created_at < NOW() - INTERVAL '48 hours'`
    ).catch(() => ({ rows: [{ cnt: 0 }] }));
    dbStaleIntents = (r.rows && r.rows[0] && r.rows[0].cnt) || 0;
  }

  const summary = {
    activeHolds,
    heldAmount,
    dbStaleIntents,
    checkedAt: new Date().toISOString()
  };
  logger.info('ledger_audit_complete', summary);
  return summary;
}

module.exports = { runLedgerAudit };
