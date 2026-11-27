'use strict';

const express = require('express');
const { requireAuth, canManageInstitution } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createTenantBrandingRouter({ db = null } = {}) {
  const router = express.Router();
  const configs = new Map();

  function isHexColor(val) {
    return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim());
  }

  router.get('/:institutionId', (req, res) => {
    const instId = String(req.params.institutionId);
    const cfg = configs.get(instId) || {
      institutionId: instId,
      displayName: 'Partner Institution',
      primaryColor: '#1e3a8a',
      accentColor: '#0f766e',
      logoUrl: null,
      ssoEnabled: false
    };
    return res.json({ ok: true, branding: cfg });
  });

  router.put('/:institutionId', requireAuth, async (req, res, next) => {
    try {
      const instId = String(req.params.institutionId);
      if (!canManageInstitution(req.user, instId)) {
        return res.status(403).json({
          error: { code: 'FORBIDDEN', message: 'Not authorized to manage this institution' }
        });
      }

      const prev = configs.get(instId) || {
        institutionId: instId,
        displayName: 'Partner Institution',
        primaryColor: '#1e3a8a',
        accentColor: '#0f766e',
        logoUrl: null,
        ssoEnabled: false
      };

      const nextPrimary = req.body.primaryColor || prev.primaryColor;
      const nextAccent = req.body.accentColor || prev.accentColor;
      if (!isHexColor(nextPrimary) || !isHexColor(nextAccent)) {
        throw new ValidationError('primaryColor and accentColor must be valid 6-digit hex colors');
      }

      const updated = Object.assign({}, prev, {
        displayName: req.body.displayName ? String(req.body.displayName).trim() : prev.displayName,
        primaryColor: nextPrimary.trim(),
        accentColor: nextAccent.trim(),
        logoUrl: req.body.logoUrl !== undefined ? req.body.logoUrl : prev.logoUrl,
        ssoEnabled: req.body.ssoEnabled !== undefined ? Boolean(req.body.ssoEnabled) : prev.ssoEnabled,
        updatedAt: new Date().toISOString()
      });

      configs.set(instId, updated);
      await recordAudit({
        db,
        req,
        action: 'institution.branding_updated',
        entityType: 'institution',
        entityId: instId,
        before: prev,
        after: updated
      });

      return res.json({ ok: true, branding: updated });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createTenantBrandingRouter;
