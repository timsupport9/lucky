'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { referralAttributionEngine } = require('../lib/referral-attribution');

function createReferralAttributionRouter() {
  const router = express.Router();

  router.get('/my-code', requireAuth, (req, res) => {
    const summary = referralAttributionEngine.getSummaryForReferrer(req.user.id);
    res.json({ ok: true, ...summary });
  });

  router.post(
    '/attribute',
    validateMiddleware({
      body: {
        referralCode: { type: 'string', required: true },
        refereeId: { type: 'string', required: true },
        referrerIp: { type: 'string', default: '' },
        refereeIp: { type: 'string', default: '' }
      }
    }),
    (req, res, next) => {
      try {
        const attribution = referralAttributionEngine.attributeSignup({
          ...req.body,
          refereeIp: req.body.refereeIp || req.ip || ''
        });
        res.status(201).json({ ok: true, attribution });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/qualify/:refereeId', requireAuth, (req, res, next) => {
    try {
      const attribution = referralAttributionEngine.qualifyFirstBookingOrEnrollment(req.params.refereeId);
      res.json({ ok: true, attribution });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = createReferralAttributionRouter;
