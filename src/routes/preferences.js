'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');

const memoryPrefs = new Map();

const DEFAULT_PREFS = {
  locale: 'en',
  timezone: 'Africa/Nairobi',
  emailNotifications: true,
  pushNotifications: true,
  marketingEmails: false,
  theme: 'system'
};

function createPreferencesRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      if (db && typeof db.query === 'function') {
        const result = await db.query('SELECT preferences FROM users WHERE id = $1', [req.user.id]).catch(() => null);
        const saved = result && result.rows && result.rows[0] ? result.rows[0].preferences : null;
        return res.json({ ok: true, preferences: Object.assign({}, DEFAULT_PREFS, saved || {}) });
      }
      return res.json({
        ok: true,
        preferences: Object.assign({}, DEFAULT_PREFS, memoryPrefs.get(String(req.user.id)) || {})
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch(
    '/',
    requireAuth,
    validateMiddleware({
      body: {
        locale: { type: 'string', enum: ['en', 'sw', 'fr'] },
        timezone: { type: 'string', maxLength: 64 },
        emailNotifications: { type: 'boolean' },
        pushNotifications: { type: 'boolean' },
        marketingEmails: { type: 'boolean' },
        theme: { type: 'string', enum: ['light', 'dark', 'system'] }
      }
    }),
    async (req, res, next) => {
      try {
        const uid = String(req.user.id);
        const merged = Object.assign({}, DEFAULT_PREFS, memoryPrefs.get(uid) || {}, req.body);
        memoryPrefs.set(uid, merged);

        if (db && typeof db.query === 'function') {
          await db.query('UPDATE users SET preferences = $1 WHERE id = $2', [JSON.stringify(merged), req.user.id]).catch(() => {});
        }

        return res.json({ ok: true, preferences: merged });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
}

module.exports = createPreferencesRouter;
