'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ContentRightsService } = require('../services/content-rights-service');

const MODULE_MANIFEST = {
  name: 'content-rights',
  domain: 'Archive Ported: Marketplace, CRM & Content',
  version: '1.0.0',
  apiPrefix: '/api/v1/content-rights',
  permissions: ['content-rights:read', 'content-rights:write'],
};

function createContentRightsRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ContentRightsService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'content-rights', summary: 'Course & resource copyright ownership, licenses, and permissions audit', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/licenses', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'content-rights', data });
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
  createContentRightsRouter,
};
