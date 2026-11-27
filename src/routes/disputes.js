'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { roundMoney } = require('../lib/currency');
const { recordAudit } = require('../lib/audit');

function createDisputesRouter({ db = null } = {}) {
  const router = express.Router();
  const disputes = new Map();

  router.get('/', requireAuth, (req, res) => {
    const isReviewer = ['admin', 'finance', 'staff'].includes(req.user.role);
    const uid = String(req.user.id);
    const items = Array.from(disputes.values()).filter(
      (d) => isReviewer || d.openedBy === uid || d.respondentId === uid
    );
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const referenceType = String(req.body.referenceType || 'order').trim();
      const referenceId = String(req.body.referenceId || '').trim();
      const respondentId = req.body.respondentId ? String(req.body.respondentId).trim() : null;
      const currency = String(req.body.currency || 'KES').toUpperCase();
      const claimedAmount = roundMoney(req.body.amount, currency);
      const reason = String(req.body.reason || '').trim();

      if (!referenceId || !reason || !(claimedAmount > 0)) {
        throw new ValidationError('referenceId, reason, and positive amount are required');
      }

      const id = `dsp_${crypto.randomBytes(5).toString('hex')}`;
      const record = {
        id,
        referenceType,
        referenceId,
        openedBy: String(req.user.id),
        respondentId,
        currency,
        claimedAmount,
        refundedAmount: 0,
        reason,
        status: 'open',
        resolutionNotes: null,
        createdAt: new Date().toISOString(),
        resolvedAt: null
      };
      disputes.set(id, record);

      await recordAudit({
        db,
        req,
        action: 'dispute.opened',
        entityType: 'dispute',
        entityId: id,
        after: record
      });

      return res.status(201).json({ ok: true, dispute: record });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/resolve', requireAuth, requireRole('admin', 'finance', 'staff'), async (req, res, next) => {
    try {
      const dsp = disputes.get(req.params.id);
      if (!dsp) throw new NotFoundError('Dispute not found');

      const decision = String(req.body.decision || 'resolved_no_refund').trim();
      const allowed = ['refunded_full', 'refunded_partial', 'resolved_no_refund', 'rejected'];
      if (!allowed.includes(decision)) {
        throw new ValidationError(`Invalid decision: ${decision}`);
      }

      let refundAmt = 0;
      if (decision === 'refunded_full') {
        refundAmt = dsp.claimedAmount;
      } else if (decision === 'refunded_partial') {
        refundAmt = roundMoney(req.body.refundAmount, dsp.currency);
        if (!(refundAmt > 0) || refundAmt > dsp.claimedAmount) {
          throw new ValidationError('Partial refundAmount must be between 0 and claimedAmount');
        }
      }

      dsp.status = decision;
      dsp.refundedAmount = refundAmt;
      dsp.resolutionNotes = req.body.notes ? String(req.body.notes).trim() : '';
      dsp.resolvedBy = String(req.user.id);
      dsp.resolvedAt = new Date().toISOString();

      await recordAudit({
        db,
        req,
        action: 'dispute.resolved',
        entityType: 'dispute',
        entityId: dsp.id,
        after: { status: dsp.status, refundedAmount: dsp.refundedAmount }
      });

      return res.json({ ok: true, dispute: dsp });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createDisputesRouter;
