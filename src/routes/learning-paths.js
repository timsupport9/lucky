'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createLearningPathsRouter() {
  const router = express.Router();
  const paths = new Map(); // pathId -> pathObj
  const enrollments = new Map(); // `${userId}:${pathId}` -> { completedSteps: Set, updatedAt }

  // Seed a default track so learners have immediate sample data
  paths.set('lp-fullstack', {
    id: 'lp-fullstack',
    title: 'Full-Stack Engineering Track',
    category: 'Software Engineering',
    steps: [
      { id: 'st-1', title: 'HTTP, REST & Authentication Fundamentals', durationHours: 6 },
      { id: 'st-2', title: 'Relational Modeling, Indexes & Transactions', durationHours: 8 },
      { id: 'st-3', title: 'Automated Testing, CI/CD & Production Hardening', durationHours: 6 }
    ],
    createdAt: '2026-01-10T08:00:00.000Z'
  });

  router.get('/', (_req, res) => {
    return res.json({ ok: true, items: Array.from(paths.values()) });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const title = String(req.body.title || '').trim();
    const category = String(req.body.category || 'General').trim();
    const rawSteps = Array.isArray(req.body.steps) ? req.body.steps : [];

    if (!title || rawSteps.length === 0) {
      return next(new ValidationError('title and at least one step are required'));
    }

    const steps = rawSteps.map((s, idx) => ({
      id: String(s.id || `st_${idx + 1}`),
      title: String(s.title || `Step ${idx + 1}`).trim(),
      durationHours: Math.max(0.5, Number(s.durationHours || 2))
    }));

    const id = `lp_${crypto.randomBytes(4).toString('hex')}`;
    const record = {
      id,
      title,
      category,
      steps,
      createdBy: String(req.user.id),
      createdAt: new Date().toISOString()
    };
    paths.set(id, record);
    return res.status(201).json({ ok: true, path: record });
  });

  router.post('/:pathId/steps/:stepId/complete', requireAuth, (req, res, next) => {
    const track = paths.get(req.params.pathId);
    if (!track) return next(new NotFoundError('Learning path not found'));
    const stepExists = track.steps.some((s) => s.id === req.params.stepId);
    if (!stepExists) return next(new NotFoundError('Learning path step not found'));

    const key = `${req.user.id}:${track.id}`;
    if (!enrollments.has(key)) {
      enrollments.set(key, { completedSteps: new Set(), updatedAt: new Date().toISOString() });
    }
    const state = enrollments.get(key);
    state.completedSteps.add(req.params.stepId);
    state.updatedAt = new Date().toISOString();

    const completedCount = state.completedSteps.size;
    const totalSteps = track.steps.length;
    const progressPct = Math.round((completedCount / totalSteps) * 100);

    return res.json({
      ok: true,
      pathId: track.id,
      stepId: req.params.stepId,
      completedSteps: Array.from(state.completedSteps),
      completedCount,
      totalSteps,
      progressPct,
      updatedAt: state.updatedAt
    });
  });

  return router;
}

module.exports = createLearningPathsRouter;
