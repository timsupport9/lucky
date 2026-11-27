'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createCohortAlertsRouter() {
  const router = express.Router();
  const thresholdsByCohort = new Map();

  router.post('/:cohortId/evaluate', requireAuth, requireRole('admin', 'institution_admin', 'expert'), (req, res, next) => {
    const cohortId = String(req.params.cohortId || '').trim();
    const minCompletionPct = Number(req.body.minCompletionPct ?? 50);
    const learners = Array.isArray(req.body.learners) ? req.body.learners : [];

    if (!cohortId || !Number.isFinite(minCompletionPct) || minCompletionPct < 0 || minCompletionPct > 100) {
      return next(new ValidationError('Valid cohortId and minCompletionPct (0-100) are required'));
    }

    thresholdsByCohort.set(cohortId, { minCompletionPct, updatedAt: new Date().toISOString() });

    const atRisk = learners
      .filter((l) => Number(l.completionPct || 0) < minCompletionPct)
      .map((l) => ({
        userId: String(l.userId || l.id || 'unknown'),
        name: String(l.name || l.userId || 'Learner'),
        completionPct: Number(l.completionPct || 0),
        gapPct: Number((minCompletionPct - Number(l.completionPct || 0)).toFixed(1))
      }));

    return res.json({
      ok: true,
      cohortId,
      minCompletionPct,
      totalEvaluated: learners.length,
      atRiskCount: atRisk.length,
      atRisk
    });
  });

  return router;
}

module.exports = createCohortAlertsRouter;
