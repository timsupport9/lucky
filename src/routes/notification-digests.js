'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { notificationDigestEngine } = require('../lib/notification-digests');

function createNotificationDigestsRouter() {
  const router = express.Router();

  router.get('/preferences', requireAuth, (req, res) => {
    res.json({ ok: true, preferences: notificationDigestEngine.getPreferences(req.user.id) });
  });

  router.put(
    '/preferences',
    requireAuth,
    validateMiddleware({
      body: {
        frequency: { type: 'string', required: true, enum: ['instant', 'daily', 'weekly', 'muted'] },
        channels: { type: 'array', default: ['in_app', 'email'] },
        quietHoursStart: { type: 'string', default: '22:00' },
        quietHoursEnd: { type: 'string', default: '06:00' }
      }
    }),
    (req, res, next) => {
      try {
        const preferences = notificationDigestEngine.setPreferences(req.user.id, req.body);
        res.json({ ok: true, preferences });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/enqueue',
    requireAuth,
    validateMiddleware({
      body: {
        userId: { type: 'string' },
        category: { type: 'string', default: 'general' },
        title: { type: 'string', required: true, maxLength: 200 },
        body: { type: 'string', default: '', maxLength: 2000 },
        priority: { type: 'string', default: 'normal' }
      }
    }),
    (req, res, next) => {
      try {
        const event = notificationDigestEngine.enqueueEvent({
          ...req.body,
          userId: req.body.userId || req.user.id
        });
        res.status(201).json({ ok: true, event });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/flush', requireAuth, (req, res, next) => {
    try {
      const digest = notificationDigestEngine.flushDigestForUser(req.user.id, req.body || {});
      res.json({ ok: true, digest });
    } catch (err) {
      next(err);
    }
  });

  router.get('/history', requireAuth, (req, res) => {
    res.json({ ok: true, digests: notificationDigestEngine.listDigestsForUser(req.user.id) });
  });

  return router;
}

module.exports = createNotificationDigestsRouter;
