'use strict';

const express = require('express');
const queue = require('../lib/queue');

function createHealthRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'experthub-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  router.get('/ready', async (_req, res) => {
    const checks = {
      api: 'ok',
      database: 'not_configured',
      queue: queue.getStats()
    };

    let healthy = true;

    if (db && typeof db.query === 'function') {
      const t0 = Date.now();
      try {
        await db.query('SELECT 1');
        checks.database = { status: 'ok', latencyMs: Date.now() - t0 };
      } catch (err) {
        healthy = false;
        checks.database = { status: 'error', message: err.message };
      }
    } else if (process.env.DEMO_MODE === 'true') {
      checks.database = { status: 'demo_mode' };
    }

    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ready' : 'degraded',
      checks,
      timestamp: new Date().toISOString()
    });
  });

  return router;
}

module.exports = createHealthRouter;
