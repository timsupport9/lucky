#!/usr/bin/env node
'use strict';

async function verifyPaymentIntegrity(db) {
  const errors = [];
  if (!db || typeof db.query !== 'function') {
    return { ok: false, errors: ['Database connection required to verify ledger and payment integrity'] };
  }
  const { rows } = await db.query(`
    SELECT transaction_ref
    FROM ledger_entries
    GROUP BY transaction_ref
    HAVING SUM(debit_cents) <> SUM(credit_cents)
  `);
  if (rows && rows.length > 0) {
    errors.push(`Unbalanced ledger transaction references: ${rows.length}`);
  }
  return { ok: errors.length === 0, errors, checkedAt: new Date().toISOString() };
}

if (require.main === module) {
  verifyPaymentIntegrity(null).then((res) => {
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  });
}

module.exports = { verifyPaymentIntegrity };
