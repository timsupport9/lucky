'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { IntellectualPropertyService } = require('../services/intellectual-property-service');

const MODULE_MANIFEST = {
  name: 'intellectual-property',
  domain: 'Archive Ported: Marketplace, CRM & Content',
  version: '1.0.0',
  apiPrefix: '/api/v1/intellectual-property',
  permissions: ['intellectual-property:read', 'intellectual-property:write'],
};

function createIntellectualPropertyRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new IntellectualPropertyService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'intellectual-property', summary: 'Creator IP attribution, licensing rights, and infringement claim tracking', data });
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
  createIntellectualPropertyRouter,
};
