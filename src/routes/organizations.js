'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { OrganizationsService } = require('../services/organizations-service');

const MODULE_MANIFEST = {
  name: 'organizations',
  domain: 'Foundation & People',
  version: '1.0.0',
  apiPrefix: '/api/v1/organizations',
  permissions: ['organizations:read', 'organizations:write'],
};

function createOrganizationsRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new OrganizationsService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.listMine(req.query, req.user || {});
      res.json({ success: true, module: 'organizations', summary: 'Organizations management module', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'organizations', data });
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
  createOrganizationsRouter,
};
