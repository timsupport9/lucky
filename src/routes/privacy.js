'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { recordAudit } = require('../lib/audit');

function createPrivacyRouter({ db = null } = {}) {
  const router = express.Router();
  const requests = [];

  router.post('/export-request', requireAuth, async (req, res, next) => {
    try {
      const entry = {
        id: `dr_${crypto.randomBytes(6).toString('hex')}`,
        userId: req.user.id,
        type: 'export',
        status: 'queued',
        createdAt: new Date().toISOString()
      };
      requests.push(entry);
      await recordAudit({
        db,
        req,
        action: 'privacy.export_requested',
        entityType: 'user',
        entityId: req.user.id
      });
      return res.status(202).json({ ok: true, request: entry });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/deletion-request', requireAuth, async (req, res, next) => {
    try {
      const entry = {
        id: `dr_${crypto.randomBytes(6).toString('hex')}`,
        userId: req.user.id,
        type: 'deletion',
        status: 'pending_review',
        createdAt: new Date().toISOString()
      };
      requests.push(entry);
      await recordAudit({
        db,
        req,
        action: 'privacy.deletion_requested',
        entityType: 'user',
        entityId: req.user.id
      });
      return res.status(202).json({ ok: true, request: entry });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createPrivacyRouter;
