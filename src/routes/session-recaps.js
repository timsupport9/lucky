'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createSessionRecapsRouter() {
  const router = express.Router();
  const recapsBySession = new Map(); // sessionId -> { sessionId, authorId, summary, actionItems: [], updatedAt }

  router.get('/:sessionId', requireAuth, (req, res, next) => {
    const recap = recapsBySession.get(req.params.sessionId);
    if (!recap) return next(new NotFoundError('Session recap not found'));
    return res.json({ ok: true, recap });
  });

  router.put('/:sessionId', requireAuth, (req, res, next) => {
    const summary = String(req.body.summary || '').trim();
    const rawItems = Array.isArray(req.body.actionItems) ? req.body.actionItems : [];
    if (!summary && rawItems.length === 0) {
      return next(new ValidationError('summary or actionItems is required'));
    }

    const actionItems = rawItems.map((item, idx) => {
      if (typeof item === 'string') {
        return { id: `act_${idx + 1}`, title: item.trim(), completed: false };
      }
      return {
        id: String(item.id || `act_${idx + 1}`),
        title: String(item.title || '').trim(),
        completed: Boolean(item.completed)
      };
    }).filter((x) => x.title.length > 0);

    const record = {
      id: `rcp_${crypto.randomBytes(4).toString('hex')}`,
      sessionId: String(req.params.sessionId),
      authorId: String(req.user.id),
      summary,
      actionItems,
      updatedAt: new Date().toISOString()
    };

    recapsBySession.set(String(req.params.sessionId), record);
    return res.status(200).json({ ok: true, recap: record });
  });

  return router;
}

module.exports = createSessionRecapsRouter;
