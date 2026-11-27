'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createAssignmentsRouter({ db = null } = {}) {
  const router = express.Router();
  const assignments = new Map(); // assignmentId -> { id, courseId, title, maxPoints, rubric: [], createdAt }
  const submissions = new Map(); // `${assignmentId}:${userId}` -> submissionObj

  router.get('/', (_req, res) => {
    return res.json({ ok: true, items: Array.from(assignments.values()) });
  });

  router.post('/', requireAuth, requireRole('expert', 'admin', 'institution_admin'), async (req, res, next) => {
    try {
      const title = String(req.body.title || '').trim();
      const courseId = String(req.body.courseId || 'general').trim();
      const maxPoints = Math.max(1, Number(req.body.maxPoints || 100));
      const rubric = Array.isArray(req.body.rubric)
        ? req.body.rubric.map((r, i) => ({
            id: String(r.id || `crit_${i + 1}`),
            criterion: String(r.criterion || `Criterion ${i + 1}`).trim(),
            weight: Math.max(1, Number(r.weight || 1))
          }))
        : [];

      if (!title) throw new ValidationError('Assignment title is required');

      const id = `asg_${crypto.randomBytes(5).toString('hex')}`;
      const record = {
        id,
        courseId,
        title,
        maxPoints,
        rubric,
        createdBy: String(req.user.id),
        createdAt: new Date().toISOString()
      };
      assignments.set(id, record);

      await recordAudit({
        db,
        req,
        action: 'assignment.created',
        entityType: 'assignment',
        entityId: id,
        after: record
      });

      return res.status(201).json({ ok: true, assignment: record });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/submit', requireAuth, (req, res, next) => {
    const asg = assignments.get(req.params.id);
    if (!asg) return next(new NotFoundError('Assignment not found'));

    const content = String(req.body.content || '').trim();
    const artifactUrl = req.body.artifactUrl ? String(req.body.artifactUrl).trim() : null;
    if (!content && !artifactUrl) {
      return next(new ValidationError('Submission content or artifactUrl is required'));
    }

    const key = `${asg.id}:${req.user.id}`;
    const sub = {
      id: `sub_${crypto.randomBytes(5).toString('hex')}`,
      assignmentId: asg.id,
      userId: String(req.user.id),
      content,
      artifactUrl,
      score: null,
      feedback: null,
      status: 'submitted',
      submittedAt: new Date().toISOString()
    };
    submissions.set(key, sub);
    return res.status(201).json({ ok: true, submission: sub });
  });

  router.post('/:id/grade', requireAuth, requireRole('expert', 'admin', 'institution_admin'), (req, res, next) => {
    const asg = assignments.get(req.params.id);
    if (!asg) return next(new NotFoundError('Assignment not found'));

    const targetUserId = String(req.body.userId || '').trim();
    const sub = submissions.get(`${asg.id}:${targetUserId}`);
    if (!sub) return next(new NotFoundError('Submission not found for learner'));

    const rawScore = Number(req.body.score);
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > asg.maxPoints) {
      return next(new ValidationError(`score must be between 0 and ${asg.maxPoints}`));
    }

    sub.score = rawScore;
    sub.feedback = req.body.feedback ? String(req.body.feedback).trim() : '';
    sub.gradedBy = String(req.user.id);
    sub.gradedAt = new Date().toISOString();
    sub.status = 'graded';

    return res.json({ ok: true, submission: sub });
  });

  return router;
}

module.exports = createAssignmentsRouter;
