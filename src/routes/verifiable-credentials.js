'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { verifiableCredentialRegistry } = require('../lib/verifiable-credentials');

function createVerifiableCredentialsRouter() {
  const router = express.Router();

  router.post(
    '/issue',
    requireRole(['expert', 'institution_admin', 'admin']),
    validateMiddleware({
      body: {
        userId: { type: 'string', required: true },
        recipientName: { type: 'string', required: true },
        recipientEmail: { type: 'string', maxLength: 180 },
        courseOrProgrammeId: { type: 'string', required: true },
        title: { type: 'string', required: true, maxLength: 200 },
        skills: { type: 'array', default: [] },
        scorePercent: { type: 'number', min: 0, max: 100 }
      }
    }),
    (req, res, next) => {
      try {
        const credential = verifiableCredentialRegistry.issueCredential({
          issuerId: req.user.institution_id || req.user.id,
          ...req.body
        });
        res.status(201).json({ ok: true, credential });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/verify/:hashOrId', (req, res) => {
    const verification = verifiableCredentialRegistry.verify(req.params.hashOrId);
    res.status(verification.valid ? 200 : 400).json({ ok: verification.valid, ...verification });
  });

  router.post(
    '/:hashOrId/revoke',
    requireRole(['institution_admin', 'admin']),
    (req, res, next) => {
      try {
        const revoked = verifiableCredentialRegistry.revoke(
          req.params.hashOrId,
          req.body.reason || 'Revoked by issuing authority'
        );
        res.json({ ok: true, credential: revoked });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/mine', requireAuth, (req, res) => {
    const credentials = verifiableCredentialRegistry.listForUser(req.user.id);
    res.json({ ok: true, credentials });
  });

  return router;
}

module.exports = createVerifiableCredentialsRouter;
