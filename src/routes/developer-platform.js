'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { DeveloperPlatformService } = require('../services/developer-platform-service');

const MODULE_MANIFEST = {
  name: 'developer-platform',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/developer-platform',
  permissions: ['developer-platform:read', 'developer-platform:write'],
};

function createDeveloperPlatformRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new DeveloperPlatformService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'developer-platform', summary: 'Third-party developer OAuth apps, API keys, usage quotas, and webhooks', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/apps', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'developer-platform', data });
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
  createDeveloperPlatformRouter,
};
