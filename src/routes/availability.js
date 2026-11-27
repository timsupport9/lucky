'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError, ConflictError } = require('../lib/errors');

function createAvailabilityRouter() {
  const router = express.Router();
  const slotsByExpert = new Map(); // expertId -> Array<{ id, startAt, endAt, bookedBy, status }>

  function getExpertSlots(expertId) {
    const key = String(expertId);
    if (!slotsByExpert.has(key)) slotsByExpert.set(key, []);
    return slotsByExpert.get(key);
  }

  router.get('/:expertId/slots', (req, res) => {
    const onlyOpen = String(req.query.openOnly || 'false') === 'true';
    const slots = getExpertSlots(req.params.expertId).filter((s) => !onlyOpen || s.status === 'open');
    return res.json({ ok: true, expertId: String(req.params.expertId), slots });
  });

  router.post('/slots', requireAuth, (req, res, next) => {
    const expertId = String(req.body.expertId || req.user.id);
    const startAt = String(req.body.startAt || '').trim();
    const endAt = String(req.body.endAt || '').trim();
    if (!startAt || !endAt) {
      return next(new ValidationError('startAt and endAt are required'));
    }

    const startMs = Date.parse(startAt);
    const endMs = Date.parse(endAt);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      return next(new ValidationError('endAt must be a valid timestamp after startAt'));
    }

    const slot = {
      id: `slt_${crypto.randomBytes(5).toString('hex')}`,
      expertId,
      startAt: new Date(startMs).toISOString(),
      endAt: new Date(endMs).toISOString(),
      bookedBy: null,
      status: 'open'
    };

    const list = getExpertSlots(expertId);
    list.push(slot);
    return res.status(201).json({ ok: true, slot });
  });

  router.post('/slots/:slotId/book', requireAuth, (req, res, next) => {
    const expertId = String(req.body.expertId || '');
    const allLists = expertId ? [getExpertSlots(expertId)] : Array.from(slotsByExpert.values());

    let foundSlot = null;
    for (const list of allLists) {
      const candidate = list.find((s) => s.id === req.params.slotId);
      if (candidate) {
        foundSlot = candidate;
        break;
      }
    }

    if (!foundSlot) return next(new NotFoundError('Availability slot not found'));
    if (foundSlot.status !== 'open') {
      return next(new ConflictError('Availability slot is already booked or unavailable'));
    }

    foundSlot.status = 'booked';
    foundSlot.bookedBy = String(req.user.id);
    foundSlot.bookedAt = new Date().toISOString();

    return res.status(200).json({ ok: true, slot: foundSlot });
  });

  return router;
}

module.exports = createAvailabilityRouter;
