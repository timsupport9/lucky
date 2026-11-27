'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { webhookQuarantineEngine } = require('../lib/webhook-quarantine');
const { recordAudit } = require('../lib/audit');

function createWebhookQuarantineRouter() {
  const router = express.Router();

  router.post(
    '/quarantine',
    requireRole(['admin', 'super_admin']),
    validateMiddleware({
      body: {
        provider: { type: 'string', required: true },
        eventId: { type: 'string' },
        reason: { type: 'string', default: 'signature_mismatch' },
        payload: { type: 'object', default: {} }
      }
    }),
    (req, res, next) => {
      try {
        const entry = webhookQuarantineEngine.quarantineEvent(req.body);
        recordAudit({
          actorId: req.user.id,
          action: 'webhook.event_quarantined',
          resourceType: 'webhook_quarantine',
          resourceId: entry.id,
          metadata: { provider: entry.provider, reason: entry.reason }
        });
        res.status(201).json({ ok: true, entry });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/', requireRole(['admin', 'super_admin']), (req, res) => {
    const entries = webhookQuarantineEngine.listEntries({
      status: req.query.status || null,
      provider: req.query.provider || null
    });
    res.json({ ok: true, entries });
  });

  router.post(
    '/:id/resolve',
    requireRole(['admin', 'super_admin']),
    validateMiddleware({
      body: {
        action: { type: 'string', required: true, enum: ['replay', 'discard'] }
      }
    }),
    (req, res, next) => {
      try {
        const entry = webhookQuarantineEngine.resolveEntry(req.params.id, {
          action: req.body.action,
          resolvedBy: req.user.id
        });
        recordAudit({
          actorId: req.user.id,
          action: `webhook.quarantine_${entry.status}`,
          resourceType: 'webhook_quarantine',
          resourceId: entry.id
        });
        res.json({ ok: true, entry });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

module.exports = createWebhookQuarantineRouter;
