'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createBookmarksRouter() {
  const router = express.Router();
  const bookmarksByUser = new Map(); // userId -> Array<bookmark>

  function listUserBookmarks(userId) {
    const key = String(userId);
    if (!bookmarksByUser.has(key)) bookmarksByUser.set(key, []);
    return bookmarksByUser.get(key);
  }

  router.get('/', requireAuth, (req, res) => {
    const tag = req.query.tag ? String(req.query.tag).trim().toLowerCase() : null;
    const list = listUserBookmarks(req.user.id).filter(
      (b) => !tag || (Array.isArray(b.tags) && b.tags.some((t) => String(t).toLowerCase() === tag))
    );
    return res.json({ ok: true, items: list });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const title = String(req.body.title || '').trim();
    const targetType = String(req.body.targetType || 'resource').trim();
    const targetId = String(req.body.targetId || '').trim();
    const tags = Array.isArray(req.body.tags) ? req.body.tags.map((t) => String(t).trim()).filter(Boolean) : [];

    if (!title || !targetId) {
      return next(new ValidationError('title and targetId are required'));
    }

    const entry = {
      id: `bmk_${crypto.randomBytes(5).toString('hex')}`,
      userId: String(req.user.id),
      title,
      targetType,
      targetId,
      tags,
      createdAt: new Date().toISOString()
    };
    const list = listUserBookmarks(req.user.id);
    list.unshift(entry);
    return res.status(201).json({ ok: true, bookmark: entry });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    const list = listUserBookmarks(req.user.id);
    const idx = list.findIndex((b) => b.id === req.params.id);
    if (idx === -1) return next(new NotFoundError('Bookmark not found'));
    const [removed] = list.splice(idx, 1);
    return res.json({ ok: true, deletedId: removed.id });
  });

  return router;
}

module.exports = createBookmarksRouter;
