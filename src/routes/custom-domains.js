'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { customDomainManager } = require('../lib/custom-domains');
const { recordAudit } = require('../lib/audit');

function createCustomDomainsRouter() {
  const router = express.Router();

  router.post(
    '/',
    requireRole(['institution_admin', 'admin', 'super_admin']),
    validateMiddleware({
      body: {
        institutionId: { type: 'string', required: true },
        hostname: { type: 'string', required: true }
      }
    }),
    (req, res, next) => {
      try {
        const domain = customDomainManager.registerDomain(req.body);
        recordAudit({
          actorId: req.user.id,
          action: 'institution.custom_domain_registered',
          resourceType: 'tenant_custom_domain',
          resourceId: domain.id,
          metadata: { institutionId: domain.institutionId, hostname: domain.hostname }
        });
        res.status(201).json({ ok: true, domain });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/verify', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res, next) => {
    try {
      const result = customDomainManager.verifyDomain(req.body.hostname, {
        dnsTxtRecords: req.body.dnsTxtRecords || []
      });
      res.status(result.verified ? 200 : 400).json({ ok: result.verified, ...result });
    } catch (err) {
      next(err);
    }
  });

  router.get('/resolve', (req, res) => {
    const host = req.query.host || req.headers['x-forwarded-host'] || req.headers.host || '';
    const tenant = customDomainManager.resolveTenantByHost(host);
    res.json({ ok: Boolean(tenant), tenant });
  });

  router.get('/institution/:institutionId', requireRole(['institution_admin', 'admin', 'super_admin']), (req, res) => {
    const domains = customDomainManager.listByInstitution(req.params.institutionId);
    res.json({ ok: true, domains });
  });

  return router;
}

module.exports = createCustomDomainsRouter;
