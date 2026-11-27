'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ResearchInnovationService } = require('../services/research-innovation-service');

const MODULE_MANIFEST = {
  name: 'research-innovation',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/research-innovation',
  permissions: ['research-innovation:read', 'research-innovation:write'],
};

function createResearchInnovationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ResearchInnovationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'research-innovation', summary: 'Institutional research grants, ethics approvals, and publications', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/projects', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'research-innovation', data });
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
  createResearchInnovationRouter,
};
