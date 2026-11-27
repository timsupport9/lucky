'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { richAssessmentEngine } = require('../lib/rich-assessments');

function createRichAssessmentsRouter() {
  const router = express.Router();

  router.post(
    '/',
    requireRole(['expert', 'institution_admin', 'admin']),
    validateMiddleware({
      body: {
        title: { type: 'string', required: true, maxLength: 200 },
        courseId: { type: 'string', maxLength: 120 },
        timeLimitMinutes: { type: 'integer', default: 30, min: 1, max: 300 },
        maxAttempts: { type: 'integer', default: 2, min: 1, max: 20 },
        drawCount: { type: 'integer', min: 1, max: 200 },
        passScorePercent: { type: 'number', default: 70, min: 0, max: 100 },
        questions: { type: 'array', required: true, minItems: 1 },
        rubric: { type: 'array', default: [] }
      }
    }),
    (req, res, next) => {
      try {
        const assessment = richAssessmentEngine.createAssessment({
          authorId: req.user.id,
          ...req.body
        });
        res.status(201).json({ ok: true, assessment });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/:assessmentId/attempts', requireAuth, (req, res, next) => {
    try {
      const started = richAssessmentEngine.startAttempt(req.params.assessmentId, req.user.id);
      res.status(201).json({ ok: true, ...started });
    } catch (err) {
      next(err);
    }
  });

  router.post('/attempts/:attemptId/submit', requireAuth, (req, res, next) => {
    try {
      const submission = richAssessmentEngine.submitAttempt(req.params.attemptId, req.user.id, {
        answers: req.body.answers || {}
      });
      res.json({ ok: true, submission });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/submissions/:submissionId/grade',
    requireRole(['expert', 'institution_admin', 'admin']),
    (req, res, next) => {
      try {
        const graded = richAssessmentEngine.gradeWithRubric(req.params.submissionId, {
          graderId: req.user.id,
          rubricScores: req.body.rubricScores || []
        });
        res.json({ ok: true, submission: graded });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

module.exports = createRichAssessmentsRouter;
