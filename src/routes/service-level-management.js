'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ServiceLevelManagementService } = require('../services/service-level-management-service');

const MODULE_MANIFEST = {
  name: 'service-level-management',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/service-level-management',
  permissions: ['service-level-management:read', 'service-level-management:write'],
};

function createServiceLevelManagementRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ServiceLevelManagementService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'service-level-management', summary: 'SLO/SLA adherence tracking, error budgets, and breach escalations', data });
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
  createServiceLevelManagementRouter,
};
