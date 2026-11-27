'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { InformationLifecycleService } = require('../services/information-lifecycle-service');

const MODULE_MANIFEST = {
  name: 'information-lifecycle',
  domain: 'Archive Ported: Security, Governance & Ops',
  version: '1.0.0',
  apiPrefix: '/api/v1/information-lifecycle',
  permissions: ['information-lifecycle:read', 'information-lifecycle:write'],
};

function createInformationLifecycleRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new InformationLifecycleService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'information-lifecycle', summary: 'Record classification, retention periods, and automated disposal schedules', data });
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
  createInformationLifecycleRouter,
};
