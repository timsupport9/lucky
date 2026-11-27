'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { IntegrationMarketplaceService } = require('../services/integration-marketplace-service');

const MODULE_MANIFEST = {
  name: 'integration-marketplace',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/integration-marketplace',
  permissions: ['integration-marketplace:read', 'integration-marketplace:write'],
};

function createIntegrationMarketplaceRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new IntegrationMarketplaceService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'integration-marketplace', summary: 'Verified ecosystem connector catalog, workspace installations, and permissions', data });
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
  createIntegrationMarketplaceRouter,
};
