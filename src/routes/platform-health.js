'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { PlatformHealthService } = require('../services/platform-health-service');

const MODULE_MANIFEST = {
  name: 'platform-health',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/platform-health',
  permissions: ['platform-health:read', 'platform-health:write'],
};

function createPlatformHealthRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new PlatformHealthService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'platform-health', summary: 'Cluster uptime history, subsystem probes, and operational alerts', data });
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
  createPlatformHealthRouter,
};
