'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ApiLifecycleService } = require('../services/api-lifecycle-service');

const MODULE_MANIFEST = {
  name: 'api-lifecycle',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/api-lifecycle',
  permissions: ['api-lifecycle:read', 'api-lifecycle:write'],
};

function createApiLifecycleRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ApiLifecycleService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'api-lifecycle', summary: 'API versioning registry, backwards compatibility checks, and deprecation windows', data });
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
  createApiLifecycleRouter,
};
