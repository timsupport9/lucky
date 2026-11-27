'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { e2eReadinessRunner } = require('../lib/e2e-readiness-runner');

function createE2EReadinessRouter() {
  const router = express.Router();

  router.post('/run', requireRole(['admin', 'super_admin']), async (req, res, next) => {
    try {
      const suiteName = (req.body && req.body.suiteName) || 'experthub-critical-journeys';
      const checks = Array.isArray(req.body && req.body.checks) ? req.body.checks : null;
      const report = await e2eReadinessRunner.runSuite({ suiteName, checks });
      res.status(201).json({ ok: report.status === 'passed', report });
    } catch (err) {
      next(err);
    }
  });

  router.get('/history', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, history: e2eReadinessRunner.listHistory() });
  });

  return router;
}

module.exports = createE2EReadinessRouter;
