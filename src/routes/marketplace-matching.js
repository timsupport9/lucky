'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { marketplaceMatchingEngine } = require('../lib/marketplace-matching');

function createMarketplaceMatchingRouter() {
  const router = express.Router();

  router.post('/experts', requireAuth, (req, res, next) => {
    try {
      const profile = marketplaceMatchingEngine.upsertExpertProfile({
        expertId: req.body.expertId || req.user.id,
        ...req.body
      });
      const triggeredAlerts = marketplaceMatchingEngine.evaluateAlertsForExpert(profile.expertId);
      res.status(201).json({ ok: true, profile, triggeredAlerts });
    } catch (err) {
      next(err);
    }
  });

  router.post('/match', (req, res, next) => {
    try {
      const matches = marketplaceMatchingEngine.matchExperts(req.body || {});
      res.json({ ok: true, matches, total: matches.length });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/saved-searches',
    requireAuth,
    validateMiddleware({
      body: {
        label: { type: 'string', required: true, maxLength: 120 },
        criteria: { type: 'object', default: {} },
        notifyOnMatch: { type: 'boolean', default: true }
      }
    }),
    (req, res, next) => {
      try {
        const preset = marketplaceMatchingEngine.saveSearchPreset({
          userId: req.user.id,
          label: req.body.label,
          criteria: req.body.criteria,
          notifyOnMatch: req.body.notifyOnMatch
        });
        res.status(201).json({ ok: true, preset });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/alerts', requireAuth, (req, res) => {
    const alerts = marketplaceMatchingEngine.listAlertsForUser(req.user.id);
    res.json({ ok: true, alerts });
  });

  return router;
}

module.exports = createMarketplaceMatchingRouter;
