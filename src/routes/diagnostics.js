'use strict';

const express = require('express');
const os = require('os');
const { requireAuth, requireRole } = require('../lib/permissions');

function createDiagnosticsRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/system', requireAuth, requireRole('admin'), async (_req, res, next) => {
    try {
      let dbReachable = false;
      if (db && typeof db.query === 'function') {
        try {
          await db.query('SELECT 1');
          dbReachable = true;
        } catch (_) {
          dbReachable = false;
        }
      }

      const mem = process.memoryUsage();
      return res.json({
        ok: true,
        service: 'experthub-api',
        pid: process.pid,
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
        platform: `${os.platform()}-${os.arch()}`,
        dbReachable,
        memoryMb: {
          rss: Math.round(mem.rss / (1024 * 1024)),
          heapUsed: Math.round(mem.heapUsed / (1024 * 1024)),
          heapTotal: Math.round(mem.heapTotal / (1024 * 1024))
        },
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createDiagnosticsRouter;
