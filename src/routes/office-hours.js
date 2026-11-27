'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createOfficeHoursRouter() {
  const router = express.Router();
  const sessions = new Map(); // id -> { id, hostId, title, startsAt, durationMinutes, attendees: Set, createdAt }

  router.get('/', (_req, res) => {
    const items = Array.from(sessions.values()).map((s) => ({
      id: s.id,
      hostId: s.hostId,
      title: s.title,
      startsAt: s.startsAt,
      durationMinutes: s.durationMinutes,
      attendeeCount: s.attendees.size,
      createdAt: s.createdAt
    }));
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const title = String(req.body.title || '').trim();
    const startsAt = String(req.body.startsAt || '').trim();
    const durationMinutes = Math.max(15, Math.min(240, Number(req.body.durationMinutes || 60)));
    if (!title || !startsAt) {
      return next(new ValidationError('title and startsAt are required'));
    }

    const id = `oh_${crypto.randomBytes(5).toString('hex')}`;
    const record = {
      id,
      hostId: String(req.user.id),
      title,
      startsAt,
      durationMinutes,
      attendees: new Set(),
      createdAt: new Date().toISOString()
    };
    sessions.set(id, record);
    return res.status(201).json({
      ok: true,
      session: {
        id: record.id,
        hostId: record.hostId,
        title: record.title,
        startsAt: record.startsAt,
        durationMinutes: record.durationMinutes,
        attendeeCount: 0,
        createdAt: record.createdAt
      }
    });
  });

  router.post('/:id/join', requireAuth, (req, res, next) => {
    const s = sessions.get(req.params.id);
    if (!s) return next(new NotFoundError('Office hours session not found'));
    s.attendees.add(String(req.user.id));
    return res.json({ ok: true, sessionId: s.id, attendeeCount: s.attendees.size });
  });

  return router;
}

module.exports = createOfficeHoursRouter;
