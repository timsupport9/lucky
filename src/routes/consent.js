'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createConsentRouter() {
  const router = express.Router();
  const historyByUser = new Map(); // userId -> Array<{ purpose, granted, updatedAt }>

  router.get('/me', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const items = historyByUser.get(uid) || [];
    return res.json({ ok: true, userId: uid, items });
  });

  router.post('/me', requireAuth, (req, res, next) => {
    const purpose = String(req.body.purpose || '').trim();
    if (!purpose) return next(new ValidationError('consent purpose is required'));
    const granted = Boolean(req.body.granted);

    const uid = String(req.user.id);
    if (!historyByUser.has(uid)) historyByUser.set(uid, []);
    const entry = {
      purpose,
      granted,
      updatedAt: new Date().toISOString()
    };
    historyByUser.get(uid).push(entry);
    return res.status(201).json({ ok: true, entry });
  });

  return router;
}

module.exports = createConsentRouter;
