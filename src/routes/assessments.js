'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { gradeAssessment } = require('../lib/grading');
const { NotFoundError, ValidationError } = require('../lib/errors');

function createAssessmentsRouter({ assessmentsStore = new Map() } = {}) {
  const router = express.Router();

  router.get('/:id', requireAuth, (req, res, next) => {
    const assessment = assessmentsStore.get(req.params.id);
    if (!assessment) return next(new NotFoundError('Assessment not found'));
    // Strip correct answers before sending to learner
    const safeQuestions = (assessment.questions || []).map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options || [],
      points: q.points || 1
    }));
    return res.json({
      ok: true,
      assessment: {
        id: assessment.id,
        title: assessment.title,
        passingScorePct: assessment.passingScorePct || 70,
        questions: safeQuestions
      }
    });
  });

  router.post('/:id/submit', requireAuth, (req, res, next) => {
    const assessment = assessmentsStore.get(req.params.id);
    if (!assessment) return next(new NotFoundError('Assessment not found'));
    const answers = req.body && typeof req.body.answers === 'object' ? req.body.answers : null;
    if (!answers) return next(new ValidationError('answers object is required'));

    const result = gradeAssessment(
      assessment.questions || [],
      answers,
      assessment.passingScorePct || 70
    );
    return res.json({ ok: true, result });
  });

  return router;
}

module.exports = createAssessmentsRouter;
