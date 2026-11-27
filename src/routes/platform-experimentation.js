'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { PlatformExperimentationService } = require('../services/platform-experimentation-service');

const MODULE_MANIFEST = {
  name: 'platform-experimentation',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/platform-experimentation',
  permissions: ['platform-experimentation:read', 'platform-experimentation:write'],
};

function createPlatformExperimentationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new PlatformExperimentationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'platform-experimentation', summary: 'Progressive feature flag rollouts and guarded production experimentation', data });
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
  createPlatformExperimentationRouter,
};
