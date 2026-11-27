'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createEndorsementsRouter() {
  const router = express.Router();
  const endorsements = [];

  router.get('/user/:userId', (req, res) => {
    const targetId = String(req.params.userId);
    const items = endorsements.filter((e) => e.recipientId === targetId);
    return res.json({ ok: true, userId: targetId, count: items.length, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const recipientId = String(req.body.recipientId || '').trim();
    const skill = String(req.body.skill || '').trim();
    const comment = String(req.body.comment || '').trim();

    if (!recipientId || !skill) {
      return next(new ValidationError('recipientId and skill are required'));
    }
    if (recipientId === String(req.user.id)) {
      return next(new ValidationError('You cannot endorse your own profile'));
    }

    const item = {
      id: `end_${crypto.randomBytes(5).toString('hex')}`,
      endorserId: String(req.user.id),
      recipientId,
      skill,
      comment,
      createdAt: new Date().toISOString()
    };
    endorsements.push(item);
    return res.status(201).json({ ok: true, endorsement: item });
  });

  return router;
}

module.exports = createEndorsementsRouter;
