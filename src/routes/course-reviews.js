'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createCourseReviewsRouter() {
  const router = express.Router();
  const reviewsByCourse = new Map();

  function listReviews(courseId) {
    const key = String(courseId);
    if (!reviewsByCourse.has(key)) reviewsByCourse.set(key, []);
    return reviewsByCourse.get(key);
  }

  router.get('/:courseId', (req, res) => {
    const items = listReviews(req.params.courseId);
    const avgRating = items.length > 0
      ? Number((items.reduce((s, r) => s + r.rating, 0) / items.length).toFixed(2))
      : 0;
    return res.json({ ok: true, courseId: String(req.params.courseId), count: items.length, avgRating, items });
  });

  router.post('/:courseId', requireAuth, (req, res, next) => {
    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return next(new ValidationError('rating must be an integer or number between 1 and 5'));
    }
    if (!comment) {
      return next(new ValidationError('review comment is required'));
    }

    const entry = {
      id: `rev_${crypto.randomBytes(5).toString('hex')}`,
      courseId: String(req.params.courseId),
      authorId: String(req.user.id),
      rating,
      comment,
      reply: null,
      createdAt: new Date().toISOString()
    };
    listReviews(req.params.courseId).unshift(entry);
    return res.status(201).json({ ok: true, review: entry });
  });

  router.post('/:courseId/:reviewId/reply', requireAuth, requireRole('expert', 'admin', 'institution_admin'), (req, res, next) => {
    const replyText = String(req.body.reply || '').trim();
    if (!replyText) return next(new ValidationError('reply text is required'));

    const list = listReviews(req.params.courseId);
    const rev = list.find((r) => r.id === req.params.reviewId);
    if (!rev) return next(new NotFoundError('Review not found'));

    rev.reply = {
      authorId: String(req.user.id),
      text: replyText,
      repliedAt: new Date().toISOString()
    };
    return res.json({ ok: true, review: rev });
  });

  return router;
}

module.exports = createCourseReviewsRouter;
