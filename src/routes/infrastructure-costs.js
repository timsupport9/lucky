'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { InfrastructureCostsService } = require('../services/infrastructure-costs-service');

const MODULE_MANIFEST = {
  name: 'infrastructure-costs',
  domain: 'Archive Ported: Marketplace, CRM & Content',
  version: '1.0.0',
  apiPrefix: '/api/v1/infrastructure-costs',
  permissions: ['infrastructure-costs:read', 'infrastructure-costs:write'],
};

function createInfrastructureCostsRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new InfrastructureCostsService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'infrastructure-costs', summary: 'Cloud compute, storage, and queue cost telemetry and budget controls', data });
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
  createInfrastructureCostsRouter,
};
