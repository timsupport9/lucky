'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createSavedSearchesRouter() {
  const router = express.Router();
  const presetsByUser = new Map();

  function listUserPresets(userId) {
    const key = String(userId);
    if (!presetsByUser.has(key)) presetsByUser.set(key, []);
    return presetsByUser.get(key);
  }

  router.get('/', requireAuth, (req, res) => {
    return res.json({ ok: true, items: listUserPresets(req.user.id) });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const label = String(req.body.label || '').trim();
    const query = String(req.body.query || '').trim();
    const filters = req.body.filters && typeof req.body.filters === 'object' ? req.body.filters : {};
    const notifyOnMatch = Boolean(req.body.notifyOnMatch);

    if (!label || (!query && Object.keys(filters).length === 0)) {
      return next(new ValidationError('label and either query or filters are required'));
    }

    const preset = {
      id: `srp_${crypto.randomBytes(4).toString('hex')}`,
      userId: String(req.user.id),
      label,
      query,
      filters,
      notifyOnMatch,
      createdAt: new Date().toISOString()
    };
    listUserPresets(req.user.id).unshift(preset);
    return res.status(201).json({ ok: true, preset });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    const list = listUserPresets(req.user.id);
    const idx = list.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return next(new NotFoundError('Saved search preset not found'));
    const [removed] = list.splice(idx, 1);
    return res.json({ ok: true, deletedId: removed.id });
  });

  return router;
}

module.exports = createSavedSearchesRouter;
