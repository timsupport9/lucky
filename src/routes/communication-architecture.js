'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { CommunicationArchitectureService } = require('../services/communication-architecture-service');

const MODULE_MANIFEST = {
  name: 'communication-architecture',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/communication-architecture',
  permissions: ['communication-architecture:read', 'communication-architecture:write'],
};

function createCommunicationArchitectureRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new CommunicationArchitectureService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'communication-architecture', summary: 'Domain event subscriptions, reliable delivery channels, and dead-letter replay', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/dead-letter/:id/replay', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.replay(req.params.id, req.body || {}, req.user || {});
      res.json({ success: true, module: 'communication-architecture', action: 'replay', data });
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
  createCommunicationArchitectureRouter,
};
