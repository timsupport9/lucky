'use strict';

const express = require('express');
const sessionStore = require('../lib/session-store');
const { requireAuth } = require('../lib/permissions');
const { NotFoundError } = require('../lib/errors');

function createSessionsRouter() {
  const router = express.Router();

  router.get('/', requireAuth, (req, res) => {
    const currentId = req.sessionId || null;
    const items = sessionStore.listForUser(req.user.id, currentId);
    return res.json({ ok: true, items });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    const ok = sessionStore.revokeSession(req.params.id, req.user.id);
    if (!ok) return next(new NotFoundError('Session not found'));
    return res.json({ ok: true, id: req.params.id });
  });

  router.post('/revoke-others', requireAuth, (req, res) => {
    const currentId = req.sessionId || null;
    const revokedCount = sessionStore.revokeAllForUser(req.user.id, currentId);
    return res.json({ ok: true, revokedCount });
  });

  return router;
}

module.exports = createSessionsRouter;
