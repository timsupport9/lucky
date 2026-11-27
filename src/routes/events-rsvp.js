'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createEventsRsvpRouter({ db = null } = {}) {
  const router = express.Router();
  const events = new Map(); // eventId -> eventObj
  const rsvpsByEvent = new Map(); // eventId -> Map(userId -> rsvpObj)

  router.get('/', (_req, res) => {
    const items = Array.from(events.values()).map((ev) => {
      const attendees = rsvpsByEvent.get(ev.id);
      const goingCount = attendees
        ? Array.from(attendees.values()).filter((r) => r.status === 'going').length
        : 0;
      return Object.assign({}, ev, { goingCount });
    });
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const title = String(req.body.title || '').trim();
      const startsAt = String(req.body.startsAt || '').trim();
      const capacity = Math.max(1, Number(req.body.capacity || 100));
      const mode = ['online', 'in_person', 'hybrid'].includes(String(req.body.mode || '').toLowerCase())
        ? String(req.body.mode).toLowerCase()
        : 'online';

      if (!title || !startsAt) {
        throw new ValidationError('title and startsAt are required');
      }

      const id = `evt_${crypto.randomBytes(5).toString('hex')}`;
      const record = {
        id,
        hostId: String(req.user.id),
        title,
        startsAt,
        capacity,
        mode,
        status: 'published',
        createdAt: new Date().toISOString()
      };
      events.set(id, record);
      rsvpsByEvent.set(id, new Map());

      await recordAudit({
        db,
        req,
        action: 'event.created',
        entityType: 'event',
        entityId: id,
        after: record
      });

      return res.status(201).json({ ok: true, event: record });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/rsvp', requireAuth, (req, res, next) => {
    const ev = events.get(req.params.id);
    if (!ev) return next(new NotFoundError('Event not found'));

    const status = ['going', 'interested', 'cancelled'].includes(String(req.body.status || 'going').toLowerCase())
      ? String(req.body.status || 'going').toLowerCase()
      : 'going';

    const map = rsvpsByEvent.get(ev.id) || new Map();
    const goingCount = Array.from(map.values()).filter((r) => r.status === 'going' && r.userId !== String(req.user.id)).length;
    if (status === 'going' && goingCount >= ev.capacity) {
      return next(new ValidationError('Event has reached capacity'));
    }

    const ticketCode = `EH-TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const rsvp = {
      eventId: ev.id,
      userId: String(req.user.id),
      status,
      ticketCode,
      checkedInAt: null,
      updatedAt: new Date().toISOString()
    };
    map.set(String(req.user.id), rsvp);
    rsvpsByEvent.set(ev.id, map);

    return res.status(200).json({ ok: true, rsvp });
  });

  router.post('/:id/check-in', requireAuth, (req, res, next) => {
    const ev = events.get(req.params.id);
    if (!ev) return next(new NotFoundError('Event not found'));
    const targetUserId = String(req.body.userId || req.user.id);
    const map = rsvpsByEvent.get(ev.id) || new Map();
    const existing = map.get(targetUserId);
    if (!existing) return next(new NotFoundError('RSVP record not found for attendee'));

    existing.checkedInAt = new Date().toISOString();
    existing.status = 'checked_in';
    return res.json({ ok: true, rsvp: existing });
  });

  return router;
}

module.exports = createEventsRsvpRouter;
