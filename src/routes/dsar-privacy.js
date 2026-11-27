'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { dsarPrivacyEngine } = require('../lib/dsar-privacy-engine');
const { recordAudit } = require('../lib/audit');

function createDsarPrivacyRouter() {
  const router = express.Router();

  router.post('/export', requireAuth, (req, res, next) => {
    try {
      const result = dsarPrivacyEngine.exportUserData(req.user.id);
      recordAudit({
        actorId: req.user.id,
        action: 'privacy.dsar_export_completed',
        resourceType: 'dsar_request',
        resourceId: result.id
      });
      res.status(201).json({ ok: true, request: result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/erase', requireAuth, (req, res, next) => {
    try {
      const result = dsarPrivacyEngine.eraseAndAnonymizeUser(req.user.id, {
        reason: (req.body && req.body.reason) || 'user_requested_erasure'
      });
      recordAudit({
        actorId: req.user.id,
        action: 'privacy.dsar_erasure_completed',
        resourceType: 'dsar_request',
        resourceId: result.id
      });
      res.json({ ok: true, request: result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/requests', requireAuth, (req, res) => {
    const requests = dsarPrivacyEngine.listRequestsForUser(req.user.id);
    res.json({ ok: true, requests });
  });

  return router;
}

module.exports = createDsarPrivacyRouter;
