'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { normalizePagination } = require('../lib/validators');

function createAuditStreamRouter({ db = null } = {}) {
  const router = express.Router();
  const memoryEvents = [];

  router.get('/events', requireAuth, requireRole('admin'), async (req, res, next) => {
    try {
      const actionFilter = req.query.action ? String(req.query.action).trim() : null;
      const { limit, offset } = normalizePagination(req.query, { page: 1, limit: 50, maxLimit: 200 });

      if (db && typeof db.query === 'function') {
        const rowsRes = await db
          .query(
            `SELECT id, actor_id, actor_role, action, entity_type, entity_id, created_at
             FROM audit_logs
             ORDER BY id DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
          )
          .catch(() => null);
        if (rowsRes && Array.isArray(rowsRes.rows)) {
          return res.json({ ok: true, source: 'db', items: rowsRes.rows });
        }
      }

      const filtered = memoryEvents.filter((e) => !actionFilter || e.action === actionFilter);
      return res.json({
        ok: true,
        source: 'memory',
        total: filtered.length,
        items: filtered.slice(offset, offset + limit)
      });
    } catch (err) {
      return next(err);
    }
  });

  router.recordMemoryEvent = function recordMemoryEvent(evt) {
    memoryEvents.unshift(Object.assign({ createdAt: new Date().toISOString() }, evt));
  };

  return router;
}

module.exports = createAuditStreamRouter;
