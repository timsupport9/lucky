'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ProfessionalAccreditationService } = require('../services/professional-accreditation-service');

const MODULE_MANIFEST = {
  name: 'professional-accreditation',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/professional-accreditation',
  permissions: ['professional-accreditation:read', 'professional-accreditation:write'],
};

function createProfessionalAccreditationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ProfessionalAccreditationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'professional-accreditation', summary: 'Institutional licensing, accreditation renewals, and regulatory standards', data });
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
  createProfessionalAccreditationRouter,
};
