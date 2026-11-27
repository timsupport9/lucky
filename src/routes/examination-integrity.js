'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { ExaminationIntegrityService } = require('../services/examination-integrity-service');

const MODULE_MANIFEST = {
  name: 'examination-integrity',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/examination-integrity',
  permissions: ['examination-integrity:read', 'examination-integrity:write'],
};

function createExaminationIntegrityRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new ExaminationIntegrityService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'examination-integrity', summary: 'Exam proctoring telemetry, integrity risk scoring, and session controls', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/sessions', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'examination-integrity', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/sessions/:id/flag', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.flag(req.params.id, req.body || {}, req.user || {});
      res.json({ success: true, module: 'examination-integrity', action: 'flag', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/sessions/:id/complete', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.complete(req.params.id, req.body || {}, req.user || {});
      res.json({ success: true, module: 'examination-integrity', action: 'complete', data });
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
  createExaminationIntegrityRouter,
};
