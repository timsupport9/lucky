'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { observabilityAndBackupManager } = require('../lib/observability-and-backups');

function createObservabilityOpsRouter() {
  const router = express.Router();

  router.post(
    '/spans',
    requireAuth,
    validateMiddleware({
      body: {
        traceId: { type: 'string', maxLength: 128 },
        routePath: { type: 'string', required: true, maxLength: 255 },
        method: { type: 'string', default: 'GET' },
        statusCode: { type: 'integer', default: 200 },
        durationMs: { type: 'number', default: 10 }
      }
    }),
    (req, res, next) => {
      try {
        const span = observabilityAndBackupManager.recordSpan({
          ...req.body,
          userId: req.user.id
        });
        res.status(201).json({ ok: true, span });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/summary', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, summary: observabilityAndBackupManager.getSummary() });
  });

  router.post('/backups/drill', requireRole(['admin', 'super_admin']), (req, res, next) => {
    try {
      const report = observabilityAndBackupManager.runBackupRestoreDrill({
        triggeredBy: req.user.id,
        targetScope: (req.body && req.body.targetScope) || 'full_platform',
        tables: (req.body && req.body.tables) || null
      });
      res.status(201).json({ ok: true, report });
    } catch (err) {
      next(err);
    }
  });

  router.get('/backups/drills', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, reports: observabilityAndBackupManager.listDrillReports() });
  });

  return router;
}

module.exports = createObservabilityOpsRouter;
