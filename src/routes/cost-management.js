'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { CostManagementService } = require('../services/cost-management-service');

const MODULE_MANIFEST = {
  name: 'cost-management',
  domain: 'Archive Ported: Marketplace, CRM & Content',
  version: '1.0.0',
  apiPrefix: '/api/v1/cost-management',
  permissions: ['cost-management:read', 'cost-management:write'],
};

function createCostManagementRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new CostManagementService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'cost-management', summary: 'Departmental cost allocations, operating budgets, and spend forecasting', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/budgets', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'cost-management', data });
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
  createCostManagementRouter,
};
