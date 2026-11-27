'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ExpansionControlService } = require('../services/expansion-control-service');

const MODULE_MANIFEST = {
  name: 'expansion-control',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/expansion-control',
  permissions: ['expansion-control:read', 'expansion-control:write'],
};

function createExpansionControlRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ExpansionControlService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'expansion-control', summary: 'Modular capability registry, dependency compatibility checks, and safe rollbacks', data });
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
  createExpansionControlRouter,
};
