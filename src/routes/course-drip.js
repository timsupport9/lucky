'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { courseDripEngine } = require('../lib/course-drip-engine');

function createCourseDripRouter() {
  const router = express.Router();

  router.put(
    '/:courseId/modules/:moduleId/rule',
    requireRole(['expert', 'institution_admin', 'admin']),
    validateMiddleware({
      body: {
        prerequisiteModuleIds: { type: 'array', default: [] },
        dripDelayDays: { type: 'integer', default: 0, min: 0 },
        releaseAt: { type: 'string' }
      }
    }),
    (req, res, next) => {
      try {
        const rule = courseDripEngine.setModuleRule({
          courseId: req.params.courseId,
          moduleId: req.params.moduleId,
          ...req.body
        });
        res.json({ ok: true, rule });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/:courseId/modules/:moduleId/complete', requireAuth, (req, res, next) => {
    try {
      const completed = courseDripEngine.recordModuleCompletion(
        req.user.id,
        req.params.courseId,
        req.params.moduleId
      );
      res.json({ ok: true, completedModules: completed });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:courseId/modules/:moduleId/access', requireAuth, (req, res) => {
    const check = courseDripEngine.checkModuleAccess({
      userId: req.user.id,
      courseId: req.params.courseId,
      moduleId: req.params.moduleId,
      enrolledAtIso: req.query.enrolledAt || new Date().toISOString()
    });
    res.json({ ok: true, ...check });
  });

  return router;
}

module.exports = createCourseDripRouter;
