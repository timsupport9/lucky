'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { LocalizationService } = require('../services/localization-service');

const MODULE_MANIFEST = {
  name: 'localization',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/localization',
  permissions: ['localization:read', 'localization:write'],
};

function createLocalizationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new LocalizationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'localization', summary: 'Multi-region languages, currencies, and national education system presets', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/locales', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'localization', data });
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
  createLocalizationRouter,
};
