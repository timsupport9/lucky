'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { tenantRateQuotaManager } = require('../lib/tenant-rate-quotas');

function createTenantRateQuotasRouter() {
  const router = express.Router();

  router.put(
    '/:tenantId',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    validateMiddleware({
      body: {
        tier: { type: 'string', default: 'standard', enum: ['starter', 'standard', 'enterprise'] },
        requestsPerMinute: { type: 'integer', min: 1 },
        dailyQuota: { type: 'integer', min: 1 }
      }
    }),
    (req, res, next) => {
      try {
        const quota = tenantRateQuotaManager.setQuota({
          tenantId: req.params.tenantId,
          ...req.body
        });
        res.json({ ok: true, quota });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/:tenantId/consume', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res, next) => {
    try {
      const result = tenantRateQuotaManager.consumeRequest(
        req.params.tenantId,
        (req.body && req.body.cost) || 1
      );
      res.status(result.allowed ? 200 : 429).json({ ok: result.allowed, ...result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:tenantId', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res) => {
    const quota = tenantRateQuotaManager.getQuota(req.params.tenantId);
    res.json({ ok: Boolean(quota), quota });
  });

  return router;
}

module.exports = createTenantRateQuotasRouter;
