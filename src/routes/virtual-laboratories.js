'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { VirtualLaboratoriesService } = require('../services/virtual-laboratories-service');

const MODULE_MANIFEST = {
  name: 'virtual-laboratories',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/virtual-laboratories',
  permissions: ['virtual-laboratories:read', 'virtual-laboratories:write'],
};

function createVirtualLaboratoriesRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new VirtualLaboratoriesService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'virtual-laboratories', summary: 'Interactive virtual laboratory sandboxes and practical submissions', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/submissions', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'virtual-laboratories', data });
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
  createVirtualLaboratoriesRouter,
};
