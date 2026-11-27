'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createCertificatesEngineRouter({ db = null } = {}) {
  const router = express.Router();
  const certs = new Map();

  function buildHash(payload) {
    return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  router.post('/issue', requireAuth, requireRole('expert', 'admin', 'institution_admin'), async (req, res, next) => {
    try {
      const recipientId = String(req.body.recipientId || '').trim();
      const recipientName = String(req.body.recipientName || '').trim();
      const programTitle = String(req.body.programTitle || '').trim();
      const scorePct = req.body.scorePct !== undefined ? Number(req.body.scorePct) : null;

      if (!recipientId || !programTitle) {
        throw new ValidationError('recipientId and programTitle are required');
      }

      const certId = `crt_${crypto.randomBytes(5).toString('hex')}`;
      const code = `EH-CERT-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const issuedAt = new Date().toISOString();
      const base = { certId, code, recipientId, recipientName, programTitle, scorePct, issuedAt };
      const record = Object.assign({}, base, {
        status: 'ACTIVE',
        issuerId: String(req.user.id),
        signatureHash: buildHash(base),
        revokedAt: null,
        revocationReason: null
      });

      certs.set(code, record);

      await recordAudit({
        db,
        req,
        action: 'certificate.issued',
        entityType: 'certificate',
        entityId: code,
        after: { code, recipientId, programTitle, status: 'ACTIVE' }
      });

      return res.status(201).json({ ok: true, certificate: record });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/verify/:code', (req, res, next) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const cert = certs.get(code);
    if (!cert) {
      return next(new NotFoundError('Certificate not found'));
    }
    return res.json({
      ok: true,
      valid: cert.status === 'ACTIVE',
      certificate: cert
    });
  });

  router.post('/:code/revoke', requireAuth, requireRole('admin', 'institution_admin'), async (req, res, next) => {
    try {
      const code = String(req.params.code || '').trim().toUpperCase();
      const cert = certs.get(code);
      if (!cert) {
        throw new NotFoundError('Certificate not found');
      }
      cert.status = 'REVOKED';
      cert.revokedAt = new Date().toISOString();
      cert.revocationReason = req.body.reason ? String(req.body.reason).trim() : 'Administrative revocation';

      await recordAudit({
        db,
        req,
        action: 'certificate.revoked',
        entityType: 'certificate',
        entityId: code,
        after: { status: 'REVOKED', reason: cert.revocationReason }
      });

      return res.json({ ok: true, certificate: cert });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createCertificatesEngineRouter;
