'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { enterpriseOnboardingManager } = require('../lib/enterprise-onboarding');
const { recordAudit } = require('../lib/audit');

function createEnterpriseOnboardingRouter() {
  const router = express.Router();

  router.put(
    '/sso/:institutionId',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    validateMiddleware({
      body: {
        protocol: { type: 'string', default: 'oidc', enum: ['oidc', 'saml'] },
        issuerUrl: { type: 'string', required: true },
        clientId: { type: 'string', maxLength: 255 },
        metadataUrl: { type: 'string', maxLength: 255 },
        allowedDomains: { type: 'array', default: [] },
        autoProvision: { type: 'boolean', default: true },
        enabled: { type: 'boolean', default: true }
      }
    }),
    (req, res, next) => {
      try {
        const config = enterpriseOnboardingManager.configureSso({
          institutionId: req.params.institutionId,
          ...req.body
        });
        recordAudit({
          actorId: req.user.id,
          action: 'institution.sso_configured',
          resourceType: 'institution_sso',
          resourceId: req.params.institutionId,
          metadata: { protocol: config.protocol, enabled: config.enabled }
        });
        res.json({ ok: true, ssoConfig: config });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/sso/:institutionId', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res, next) => {
    try {
      const ssoConfig = enterpriseOnboardingManager.getSsoConfig(req.params.institutionId);
      res.json({ ok: true, ssoConfig });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/sso/:institutionId/callback',
    validateMiddleware({
      body: {
        email: { type: 'email', required: true },
        fullName: { type: 'string', maxLength: 160 },
        externalId: { type: 'string', maxLength: 160 },
        role: { type: 'string', default: 'user', enum: ['user', 'expert', 'institution_admin'] }
      }
    }),
    (req, res, next) => {
      try {
        const session = enterpriseOnboardingManager.authenticateSsoAssertion({
          institutionId: req.params.institutionId,
          ...req.body
        });
        res.json({ ok: true, ...session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/:institutionId/bulk-import',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    (req, res, next) => {
      try {
        const job = enterpriseOnboardingManager.processBulkCsv({
          institutionId: req.params.institutionId,
          actorId: req.user.id,
          cohortId: req.body.cohortId || null,
          csvText: req.body.csvText || '',
          rows: req.body.rows || null
        });
        recordAudit({
          actorId: req.user.id,
          action: 'institution.bulk_onboarding_imported',
          resourceType: 'bulk_onboarding_job',
          resourceId: job.id,
          metadata: { totalRows: job.totalRows, importedCount: job.importedCount, failedCount: job.failedCount }
        });
        res.status(201).json({ ok: true, job });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/:institutionId/bulk-import/jobs', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res) => {
    const jobs = enterpriseOnboardingManager.listJobsForInstitution(req.params.institutionId);
    res.json({ ok: true, jobs });
  });

  return router;
}

module.exports = createEnterpriseOnboardingRouter;
