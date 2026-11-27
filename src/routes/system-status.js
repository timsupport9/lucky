'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createSystemStatusRouter() {
  const router = express.Router();
  const state = {
    overall: 'operational', // operational | degraded | maintenance
    bannerMessage: '',
    components: {
      api: 'operational',
      database: 'operational',
      payments: 'operational',
      realtime: 'operational'
    },
    updatedAt: new Date().toISOString()
  };

  router.get('/', (_req, res) => {
    return res.json({ ok: true, status: Object.assign({}, state, { components: Object.assign({}, state.components) }) });
  });

  router.put('/', requireAuth, requireRole('admin'), (req, res, next) => {
    const allowedOverall = ['operational', 'degraded', 'maintenance'];
    const overall = req.body.overall !== undefined ? String(req.body.overall).trim().toLowerCase() : state.overall;
    if (!allowedOverall.includes(overall)) {
      return next(new ValidationError('Invalid overall status'));
    }

    state.overall = overall;
    if (req.body.bannerMessage !== undefined) {
      state.bannerMessage = String(req.body.bannerMessage).trim();
    }
    if (req.body.components && typeof req.body.components === 'object') {
      state.components = Object.assign({}, state.components, req.body.components);
    }
    state.updatedAt = new Date().toISOString();

    return res.json({ ok: true, status: Object.assign({}, state) });
  });

  return router;
}

module.exports = createSystemStatusRouter;
