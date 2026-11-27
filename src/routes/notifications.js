'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { normalizePagination } = require('../lib/validators');

function createNotificationsRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const { page, limit, offset } = normalizePagination(req.query);
      const unreadOnly = req.query.unread === 'true';

      if (db && typeof db.query === 'function') {
        const where = unreadOnly ? 'WHERE user_id = $1 AND read_at IS NULL' : 'WHERE user_id = $1';
        const result = await db.query(
          `SELECT id, type, title, body, link, read_at, created_at
           FROM notifications ${where}
           ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
          [req.user.id, limit, offset]
        );
        return res.json({ ok: true, page, limit, items: result.rows || [] });
      }

      return res.json({ ok: true, page, limit, items: [] });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id/read', requireAuth, async (req, res, next) => {
    try {
      if (db && typeof db.query === 'function') {
        await db.query(
          'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2',
          [req.params.id, req.user.id]
        );
      }
      return res.json({ ok: true, id: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/read-all', requireAuth, async (req, res, next) => {
    try {
      if (db && typeof db.query === 'function') {
        await db.query(
          'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND read_at IS NULL',
          [req.user.id]
        );
      }
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createNotificationsRouter;
