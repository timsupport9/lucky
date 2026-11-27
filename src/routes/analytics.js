'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');

function createAnalyticsRouter({ db = null, demoStore = null } = {}) {
  const router = express.Router();

  router.get('/overview', requireAuth, requireRole('admin', 'institution_admin', 'expert'), async (req, res, next) => {
    try {
      const store = demoStore || {};
      const usersCount = Array.isArray(store.users) ? store.users.length : 0;
      const coursesCount = Array.isArray(store.courses) ? store.courses.length : 0;
      const consultationsCount = Array.isArray(store.consultations) ? store.consultations.length : 0;

      let dbStats = null;
      if (db && typeof db.query === 'function') {
        const q = await db.query(
          `SELECT
             (SELECT COUNT(*)::int FROM certificates WHERE status = 'ACTIVE') AS active_certificates,
             (SELECT COUNT(*)::int FROM assessment_attempts WHERE passed = TRUE) AS passed_assessments`
        ).catch(() => null);
        if (q && q.rows && q.rows[0]) {
          dbStats = q.rows[0];
        }
      }

      return res.json({
        ok: true,
        metrics: {
          usersCount,
          coursesCount,
          consultationsCount,
          activeCertificates: dbStats ? dbStats.active_certificates : 0,
          passedAssessments: dbStats ? dbStats.passed_assessments : 0
        },
        generatedAt: new Date().toISOString()
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/cohorts', requireAuth, requireRole('admin', 'institution_admin'), (req, res) => {
    const cohorts = Array.isArray(req.query.cohorts) ? req.query.cohorts : [
      { id: 'coh-1', name: 'Cohort Alpha', enrolledCount: 32, completionPct: 78, avgScorePct: 84, atRiskCount: 3 },
      { id: 'coh-2', name: 'Cohort Beta', enrolledCount: 24, completionPct: 62, avgScorePct: 75, atRiskCount: 5 }
    ];
    return res.json({ ok: true, cohorts });
  });

  return router;
}

module.exports = createAnalyticsRouter;
