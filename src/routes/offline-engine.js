'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { OfflineEngineService } = require('../services/offline-engine-service');

const MODULE_MANIFEST = {
  name: 'offline-engine',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/offline-engine',
  permissions: ['offline-engine:read', 'offline-engine:write'],
};

function createOfflineEngineRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new OfflineEngineService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'offline-engine', summary: 'Offline learning bundle manifests, device sync state, and conflict resolution', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/sync', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'offline-engine', data });
    } catch (err) {
      next(err);
    }
  });
  router.get('/bundle', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.bundle(req.user || {});
      res.json({ success: true, module: 'offline-engine', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/resolve/:id', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.resolve(req.params.id, req.body || {}, req.user || {});
      res.json({ success: true, module: 'offline-engine', action: 'resolve', data });
    } catch (err) {
      next(err);
    }
  });

  router.get('/manifest', (_req, res) => {
    res.json({ success: true, manifest: MODULE_MANIFEST });
  });

  return router;
}

module.exports = {
  MODULE_MANIFEST,
  createOfflineEngineRouter,
};
