'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createPortfolioRouter() {
  const router = express.Router();
  const itemsByUser = new Map(); // userId -> Array<item>

  function listForUser(userId) {
    const key = String(userId);
    if (!itemsByUser.has(key)) itemsByUser.set(key, []);
    return itemsByUser.get(key);
  }

  router.get('/', requireAuth, (req, res) => {
    const items = listForUser(req.user.id);
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const title = String(req.body.title || '').trim();
    const summary = String(req.body.summary || '').trim();
    const artifactUrl = req.body.artifactUrl ? String(req.body.artifactUrl).trim() : null;
    const tags = Array.isArray(req.body.tags) ? req.body.tags.map((t) => String(t).trim()).filter(Boolean) : [];

    if (!title) {
      return next(new ValidationError('Portfolio project title is required'));
    }

    const item = {
      id: `prt_${crypto.randomBytes(5).toString('hex')}`,
      userId: String(req.user.id),
      title,
      summary,
      artifactUrl,
      tags,
      createdAt: new Date().toISOString()
    };

    const list = listForUser(req.user.id);
    list.unshift(item);
    return res.status(201).json({ ok: true, item });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    const list = listForUser(req.user.id);
    const idx = list.findIndex((i) => i.id === req.params.id);
    if (idx === -1) return next(new NotFoundError('Portfolio item not found'));
    const [removed] = list.splice(idx, 1);
    return res.json({ ok: true, deletedId: removed.id });
  });

  return router;
}

module.exports = createPortfolioRouter;
