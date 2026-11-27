'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { payoutReconciliationEngine } = require('../lib/payout-reconciliation');
const { recordAudit } = require('../lib/audit');

function createPayoutReconciliationRouter() {
  const router = express.Router();

  router.post(
    '/reconcile',
    requireRole(['admin', 'super_admin']),
    validateMiddleware({
      body: {
        currency: { type: 'string', default: 'KES' },
        entries: { type: 'array', required: true, minItems: 1 }
      }
    }),
    (req, res, next) => {
      try {
        const run = payoutReconciliationEngine.reconcileBatch({
          runBy: req.user.id,
          currency: req.body.currency,
          entries: req.body.entries
        });
        recordAudit({
          actorId: req.user.id,
          action: 'finance.payout_reconciliation_executed',
          resourceType: 'payout_reconciliation_run',
          resourceId: run.id,
          metadata: { status: run.status, varianceAmount: run.varianceAmount }
        });
        res.status(201).json({ ok: true, run });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/runs', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, runs: payoutReconciliationEngine.listRuns() });
  });

  return router;
}

module.exports = createPayoutReconciliationRouter;
