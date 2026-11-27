'use strict';

const express = require('express');
const cache = require('../lib/cache');
const { limiters } = require('../lib/rate-limit');
const { normalizePagination } = require('../lib/validators');

function createSearchRouter({ db = null, demoStore = null } = {}) {
  const router = express.Router();

  router.get('/', limiters.search.middleware(), async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim().toLowerCase();
      const type = String(req.query.type || 'all').toLowerCase();
      const { page, limit } = normalizePagination(req.query);

      const cacheKey = `search:${type}:${q}:${page}:${limit}`;
      const payload = await cache.remember(
        cacheKey,
        30,
        async () => {
          if (db && typeof db.query === 'function') {
            const pattern = `%${q}%`;
            const courses =
              type === 'all' || type === 'courses'
                ? (await db.query('SELECT id, title, category, price FROM courses WHERE LOWER(title) LIKE $1 LIMIT $2', [pattern, limit])).rows || []
                : [];
            const experts =
              type === 'all' || type === 'experts'
                ? (await db.query('SELECT id, name, specialty, hourly_rate FROM experts WHERE LOWER(name) LIKE $1 OR LOWER(specialty) LIKE $1 LIMIT $2', [pattern, limit])).rows || []
                : [];
            return { courses, experts, events: [], resources: [] };
          }

          if (demoStore) {
            const match = (item, fields) =>
              !q || fields.some((f) => String(item[f] || '').toLowerCase().includes(q));
            return {
              courses: (demoStore.courses || []).filter((c) => match(c, ['title', 'category'])).slice(0, limit),
              experts: (demoStore.experts || []).filter((e) => match(e, ['name', 'specialty'])).slice(0, limit),
              events: (demoStore.events || []).filter((ev) => match(ev, ['title'])).slice(0, limit),
              resources: (demoStore.resources || []).filter((r) => match(r, ['title'])).slice(0, limit)
            };
          }

          return { courses: [], experts: [], events: [], resources: [] };
        },
        ['catalog']
      );

      return res.json({ ok: true, query: q, type, page, limit, results: payload });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createSearchRouter;
