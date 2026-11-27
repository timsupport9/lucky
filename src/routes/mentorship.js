'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createMentorshipRouter() {
  const router = express.Router();
  const engagements = new Map();

  router.get('/', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const items = Array.from(engagements.values()).filter(
      (e) => String(e.menteeId) === uid || String(e.mentorId) === uid
    );
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const mentorId = String(req.body.mentorId || '').trim();
    const goal = String(req.body.goal || '').trim();
    if (!mentorId || !goal) {
      return next(new ValidationError('mentorId and goal are required'));
    }

    const id = `ms_${crypto.randomBytes(6).toString('hex')}`;
    const record = {
      id,
      menteeId: req.user.id,
      mentorId,
      goal,
      status: 'active',
      milestones: [],
      createdAt: new Date().toISOString()
    };
    engagements.set(id, record);
    return res.status(201).json({ ok: true, mentorship: record });
  });

  router.post('/:id/milestones', requireAuth, (req, res, next) => {
    const record = engagements.get(req.params.id);
    if (!record) return next(new NotFoundError('Mentorship engagement not found'));
    const title = String(req.body.title || '').trim();
    if (!title) return next(new ValidationError('Milestone title is required'));

    const milestone = {
      id: `item_${Date.now()}`,
      title,
      dueDate: req.body.dueDate || null,
      completed: false
    };
    record.milestones.push(milestone);
    return res.status(201).json({ ok: true, milestone });
  });

  return router;
}

module.exports = createMentorshipRouter;
