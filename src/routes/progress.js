'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createProgressRouter() {
  const router = express.Router();
  const store = new Map(); // `${userId}:${courseId}` -> { completedLessons: Set, updatedAt }

  function getRecord(userId, courseId) {
    const key = `${userId}:${courseId}`;
    if (!store.has(key)) {
      store.set(key, { userId: String(userId), courseId: String(courseId), completedLessons: new Set(), updatedAt: new Date().toISOString() });
    }
    return store.get(key);
  }

  router.get('/:courseId', requireAuth, (req, res) => {
    const rec = getRecord(req.user.id, req.params.courseId);
    const totalLessons = Math.max(1, Number(req.query.totalLessons || 10));
    const completed = Array.from(rec.completedLessons);
    const completionPct = Math.min(100, Math.round((completed.length / totalLessons) * 100));
    return res.json({
      ok: true,
      courseId: rec.courseId,
      completedLessons: completed,
      totalLessons,
      completionPct,
      updatedAt: rec.updatedAt
    });
  });

  router.post('/:courseId/lessons/:lessonId/complete', requireAuth, (req, res, next) => {
    const lessonId = String(req.params.lessonId || '').trim();
    if (!lessonId) return next(new ValidationError('lessonId is required'));
    const rec = getRecord(req.user.id, req.params.courseId);
    rec.completedLessons.add(lessonId);
    rec.updatedAt = new Date().toISOString();
    return res.json({
      ok: true,
      courseId: rec.courseId,
      lessonId,
      completedCount: rec.completedLessons.size,
      updatedAt: rec.updatedAt
    });
  });

  return router;
}

module.exports = createProgressRouter;
