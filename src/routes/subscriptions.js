'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { getEntitlements } = require('../lib/entitlements');
const { recordAudit } = require('../lib/audit');

function createSubscriptionsRouter({ db = null } = {}) {
  const router = express.Router();
  const subsByUser = new Map();

  const validPlans = ['free', 'learner_pro', 'expert_pro', 'institution_enterprise'];
  const validCycles = ['monthly', 'annual'];

  router.get('/me', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const current = subsByUser.get(uid) || {
      id: `sub_default_${uid}`,
      userId: uid,
      plan: 'free',
      billingCycle: 'monthly',
      status: 'active',
      cancelAtPeriodEnd: false,
      currentPeriodEnd: new Date(Date.now() + 30 * 86400 * 1000).toISOString()
    };
    return res.json({
      ok: true,
      subscription: current,
      entitlements: getEntitlements(current.plan)
    });
  });

  router.post('/subscribe', requireAuth, async (req, res, next) => {
    try {
      const plan = String(req.body.plan || '').trim().toLowerCase();
      const billingCycle = String(req.body.billingCycle || 'monthly').trim().toLowerCase();
      if (!validPlans.includes(plan)) {
        throw new ValidationError(`Invalid plan: ${plan}`);
      }
      if (!validCycles.includes(billingCycle)) {
        throw new ValidationError(`Invalid billingCycle: ${billingCycle}`);
      }

      const uid = String(req.user.id);
      const prev = subsByUser.get(uid) || null;
      const days = billingCycle === 'annual' ? 365 : 30;
      const record = {
        id: `sub_${crypto.randomBytes(5).toString('hex')}`,
        userId: uid,
        plan,
        billingCycle,
        status: 'active',
        cancelAtPeriodEnd: false,
        currentPeriodEnd: new Date(Date.now() + days * 86400 * 1000).toISOString(),
        updatedAt: new Date().toISOString()
      };
      subsByUser.set(uid, record);

      await recordAudit({
        db,
        req,
        action: 'subscription.updated',
        entityType: 'subscription',
        entityId: record.id,
        before: prev,
        after: record
      });

      return res.status(201).json({
        ok: true,
        subscription: record,
        entitlements: getEntitlements(record.plan)
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/cancel', requireAuth, async (req, res, next) => {
    try {
      const uid = String(req.user.id);
      const current = subsByUser.get(uid);
      if (!current) {
        throw new NotFoundError('No active subscription found to cancel');
      }
      current.cancelAtPeriodEnd = true;
      current.updatedAt = new Date().toISOString();

      await recordAudit({
        db,
        req,
        action: 'subscription.cancel_scheduled',
        entityType: 'subscription',
        entityId: current.id,
        after: { cancelAtPeriodEnd: true }
      });

      return res.json({ ok: true, subscription: current });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createSubscriptionsRouter;
