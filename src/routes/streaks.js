'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { streaksAndBadgesEngine } = require('../lib/streaks-and-badges');

function createStreaksRouter() {
  const router = express.Router();

  router.get('/me', requireAuth, (req, res) => {
    const state = streaksAndBadgesEngine.getState(req.user.id);
    return res.json({ ok: true, state });
  });

  router.post('/activity', requireAuth, (req, res) => {
    const state = streaksAndBadgesEngine.recordActivity(req.user.id, {
      activityDate: req.body.activityDate || null,
      pointsDelta: req.body.pointsDelta !== undefined ? Number(req.body.pointsDelta) : 15
    });
    return res.status(200).json({ ok: true, state });
  });

  return router;
}

module.exports = createStreaksRouter;
