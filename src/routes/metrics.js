'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { metricsRegistry } = require('../lib/metrics');

function createMetricsRouter() {
  const router = express.Router();

  router.get('/', requireAuth, requireRole('admin'), (_req, res) => {
    return res.json({
      ok: true,
      metrics: metricsRegistry.snapshot()
    });
  });

  return router;
}

module.exports = createMetricsRouter;
