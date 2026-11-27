'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { institutionalReportScheduler } = require('../lib/institutional-report-scheduler');

function createInstitutionalScheduledReportsRouter() {
  const router = express.Router();

  router.post(
    '/:institutionId/schedules',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    validateMiddleware({
      body: {
        reportName: { type: 'string', required: true, maxLength: 200 },
        cadence: { type: 'string', default: 'weekly', enum: ['daily', 'weekly', 'monthly'] },
        format: { type: 'string', default: 'csv', enum: ['csv', 'json'] },
        recipients: { type: 'array', default: [] },
        filters: { type: 'object', default: {} },
        dataset: { type: 'array', default: [] }
      }
    }),
    (req, res, next) => {
      try {
        const schedule = institutionalReportScheduler.createSchedule({
          institutionId: req.params.institutionId,
          ...req.body
        });
        res.status(201).json({ ok: true, schedule });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/:institutionId/schedules',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    (req, res) => {
      const schedules = institutionalReportScheduler.listSchedulesForInstitution(req.params.institutionId);
      res.json({ ok: true, schedules });
    }
  );

  router.post(
    '/schedules/:scheduleId/run',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    (req, res, next) => {
      try {
        const delivery = institutionalReportScheduler.runScheduleNow(req.params.scheduleId, {
          overrideRows: (req.body && req.body.rows) || null
        });
        res.status(201).json({ ok: true, delivery });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/:institutionId/deliveries',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    (req, res) => {
      const deliveries = institutionalReportScheduler.listDeliveriesForInstitution(req.params.institutionId);
      res.json({ ok: true, deliveries });
    }
  );

  return router;
}

module.exports = createInstitutionalScheduledReportsRouter;
