'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { RulesEngineService } = require('../services/rules-engine-service');

const MODULE_MANIFEST = {
  name: 'rules-engine',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/rules-engine',
  permissions: ['rules-engine:read', 'rules-engine:write'],
};

function createRulesEngineRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new RulesEngineService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'rules-engine', summary: 'Declarative policy evaluation engine and deterministic rule auditing', data });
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
  createRulesEngineRouter,
};
