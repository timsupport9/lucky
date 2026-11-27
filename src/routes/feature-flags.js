'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createFeatureFlagsRouter({ db = null } = {}) {
  const router = express.Router();
  const flags = new Map([
    ['new_assessment_runner', { key: 'new_assessment_runner', enabled: true, description: 'Interactive quiz runner v2' }],
    ['escrow_auto_release', { key: 'escrow_auto_release', enabled: false, description: 'Automated post-session escrow release' }],
    ['cohort_csv_exports', { key: 'cohort_csv_exports', enabled: true, description: 'Institutional CSV report exports' }]
  ]);

  router.get('/', (_req, res) => {
    return res.json({ ok: true, flags: Array.from(flags.values()) });
  });

  router.put('/:key', requireAuth, requireRole('admin'), async (req, res, next) => {
    try {
      const key = String(req.params.key || '').trim();
      if (!key) throw new ValidationError('Feature flag key is required');
      if (typeof req.body.enabled !== 'boolean') {
        throw new ValidationError('enabled boolean is required');
      }

      const prev = flags.get(key) || { key, enabled: false, description: '' };
      const updated = Object.assign({}, prev, {
        enabled: req.body.enabled,
        description: req.body.description !== undefined ? String(req.body.description) : prev.description,
        updatedAt: new Date().toISOString()
      });
      flags.set(key, updated);

      await recordAudit({
        db,
        req,
        action: 'feature_flag.toggled',
        entityType: 'feature_flag',
        entityId: key,
        before: { enabled: prev.enabled },
        after: { enabled: updated.enabled }
      });

      return res.json({ ok: true, flag: updated });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createFeatureFlagsRouter;
