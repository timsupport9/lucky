'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { IncidentManagementService } = require('../services/incident-management-service');

const MODULE_MANIFEST = {
  name: 'incident-management',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/incident-management',
  permissions: ['incident-management:read', 'incident-management:write'],
};

function createIncidentManagementRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new IncidentManagementService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'incident-management', summary: 'Operational incident response, severity timelines, and post-mortem recovery', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/incidents', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'incident-management', data });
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
  createIncidentManagementRouter,
};
