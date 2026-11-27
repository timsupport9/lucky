'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createWebhooksSubscriptionsRouter() {
  const router = express.Router();
  const subsByUser = new Map(); // userId -> Array<{ id, url, events: [], active, createdAt }>

  router.get('/', requireAuth, (req, res) => {
    const items = subsByUser.get(String(req.user.id)) || [];
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const url = String(req.body.url || '').trim();
    const events = Array.isArray(req.body.events) && req.body.events.length > 0
      ? req.body.events.map((e) => String(e).trim()).filter(Boolean)
      : ['payment.succeeded'];

    if (!/^https?:\/\//i.test(url)) {
      return next(new ValidationError('Valid http(s) webhook target url is required'));
    }

    const uid = String(req.user.id);
    if (!subsByUser.has(uid)) subsByUser.set(uid, []);
    const sub = {
      id: `whs_${crypto.randomBytes(5).toString('hex')}`,
      userId: uid,
      url,
      events,
      active: true,
      createdAt: new Date().toISOString()
    };
    subsByUser.get(uid).unshift(sub);
    return res.status(201).json({ ok: true, subscription: sub });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    const list = subsByUser.get(String(req.user.id)) || [];
    const idx = list.findIndex((s) => s.id === req.params.id);
    if (idx === -1) return next(new NotFoundError('Webhook subscription not found'));
    const [removed] = list.splice(idx, 1);
    return res.json({ ok: true, deletedId: removed.id });
  });

  return router;
}

module.exports = createWebhooksSubscriptionsRouter;
