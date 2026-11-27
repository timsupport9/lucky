'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { MultiRegionService } = require('../services/multi-region-service');

const MODULE_MANIFEST = {
  name: 'multi-region',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/multi-region',
  permissions: ['multi-region:read', 'multi-region:write'],
};

function createMultiRegionRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new MultiRegionService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'multi-region', summary: 'Multi-region traffic routing, failover readiness, and regional replication', data });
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
  createMultiRegionRouter,
};
