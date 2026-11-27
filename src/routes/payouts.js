'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { splitCommission, roundMoney } = require('../lib/currency');
const { executeIdempotent } = require('../lib/idempotency');
const { recordAudit } = require('../lib/audit');

function createPayoutsRouter({ db = null, commissionRate = 0.1 } = {}) {
  const router = express.Router();
  const batches = new Map();

  router.get('/', requireAuth, (req, res) => {
    const isAdmin = req.user.role === 'admin' || req.user.role === 'finance';
    const uid = String(req.user.id);
    const items = Array.from(batches.values()).filter((b) => isAdmin || String(b.expertId) === uid);
    return res.json({ ok: true, items });
  });

  router.post('/request', requireAuth, requireRole('expert', 'admin'), async (req, res, next) => {
    try {
      const idempotencyKey = req.headers['idempotency-key'] || null;
      const currency = String(req.body.currency || 'KES').toUpperCase();
      const grossAmount = roundMoney(req.body.amount, currency);
      const method = String(req.body.method || 'mpesa').trim().toLowerCase();

      if (!(grossAmount > 0)) {
        throw new ValidationError('Payout amount must be greater than zero');
      }

      const { replayed, result } = await executeIdempotent({
        db,
        scope: `payout:${req.user.id}`,
        key: idempotencyKey,
        payload: { grossAmount, currency, method },
        fn: async () => {
          const split = splitCommission(grossAmount, commissionRate, currency);
          const id = `po_${crypto.randomBytes(5).toString('hex')}`;
          const batch = {
            id,
            expertId: String(req.user.id),
            method,
            currency,
            grossAmount: split.gross,
            platformFee: split.fee,
            netAmount: split.net,
            status: 'pending_review',
            createdAt: new Date().toISOString()
          };
          batches.set(id, batch);
          await recordAudit({
            db,
            req,
            action: 'payout.requested',
            entityType: 'payout_batch',
            entityId: id,
            after: batch
          });
          return batch;
        }
      });

      return res.status(replayed ? 200 : 201).json({ ok: true, replayed, payout: result });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/approve', requireAuth, requireRole('admin', 'finance'), async (req, res, next) => {
    try {
      const batch = batches.get(req.params.id);
      if (!batch) throw new NotFoundError('Payout batch not found');
      const prevStatus = batch.status;
      batch.status = 'disbursed';
      batch.approvedBy = String(req.user.id);
      batch.disbursedAt = new Date().toISOString();

      await recordAudit({
        db,
        req,
        action: 'payout.disbursed',
        entityType: 'payout_batch',
        entityId: batch.id,
        before: { status: prevStatus },
        after: { status: batch.status }
      });

      return res.json({ ok: true, payout: batch });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createPayoutsRouter;
