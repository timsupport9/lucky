'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { TimetableOptimizationService } = require('../services/timetable-optimization-service');

const MODULE_MANIFEST = {
  name: 'timetable-optimization',
  domain: 'Archive Ported: Learning, Labs & Intelligence',
  version: '1.0.0',
  apiPrefix: '/api/v1/timetable-optimization',
  permissions: ['timetable-optimization:read', 'timetable-optimization:write'],
};

function createTimetableOptimizationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const svc = service || new TimetableOptimizationService({ db });

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.list(req.query, req.user || {});
      res.json({ success: true, module: 'timetable-optimization', summary: 'Institutional room, instructor, and cohort timetable conflict resolution', data });
    } catch (err) {
      next(err);
    }
  });
  router.post('/slots', requireAuth, async (req, res, next) => {
    try {
      const data = await svc.create(req.body || {}, req.user || {});
      res.status(201).json({ success: true, module: 'timetable-optimization', data });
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
  createTimetableOptimizationRouter,
};
