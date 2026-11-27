'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createMentorshipSessionsRouter() {
  const router = express.Router();
  const sessions = new Map();

  router.get('/', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const items = Array.from(sessions.values()).filter(
      (s) => s.mentorId === uid || s.menteeId === uid || req.user.role === 'admin'
    );
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const mentorId = String(req.body.mentorId || '').trim();
    const menteeId = String(req.body.menteeId || req.user.id).trim();
    const topic = String(req.body.topic || '').trim();
    const scheduledAt = String(req.body.scheduledAt || '').trim();
    const prepItems = Array.isArray(req.body.prepItems) ? req.body.prepItems : ['Review current goals & blockers'];

    if (!mentorId || !topic || !scheduledAt) {
      return next(new ValidationError('mentorId, topic, and scheduledAt are required'));
    }

    const id = `ms_${crypto.randomBytes(5).toString('hex')}`;
    const record = {
      id,
      mentorId,
      menteeId,
      topic,
      scheduledAt,
      status: 'scheduled',
      checklist: prepItems.map((title, idx) => ({
        id: `chk_${idx + 1}`,
        title: String(title).trim(),
        done: false
      })),
      createdAt: new Date().toISOString()
    };
    sessions.set(id, record);
    return res.status(201).json({ ok: true, session: record });
  });

  router.patch('/:id/checklist/:itemId', requireAuth, (req, res, next) => {
    const sess = sessions.get(req.params.id);
    if (!sess) return next(new NotFoundError('Mentorship session not found'));
    const item = sess.checklist.find((c) => c.id === req.params.itemId);
    if (!item) return next(new NotFoundError('Checklist item not found'));

    item.done = req.body.done !== undefined ? Boolean(req.body.done) : !item.done;
    return res.json({ ok: true, item, checklist: sess.checklist });
  });

  return router;
}

module.exports = createMentorshipSessionsRouter;
