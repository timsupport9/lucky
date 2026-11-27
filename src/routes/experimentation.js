'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ExperimentationService } = require('../services/experimentation-service');

const MODULE_MANIFEST = {
  name: 'experimentation',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/experimentation',
  permissions: ['experimentation:read', 'experimentation:write'],
};

function createExperimentationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ExperimentationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'experimentation', summary: 'A/B curriculum & UX experiments, variant assignments, and lift metrics', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/experiments', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'experimentation', data });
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
  createExperimentationRouter,
};
