'use strict';

const express = require('express');
const { requireRole } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { webhookContractVerifier } = require('../lib/webhook-contract-verifier');

function createWebhookContractsRouter() {
  const router = express.Router();

  router.post(
    '/verify',
    validateMiddleware({
      body: {
        provider: { type: 'string', required: true },
        payload: { type: 'object', required: true },
        idempotencyKey: { type: 'string' },
        signature: { type: 'string', default: '' },
        secret: { type: 'string', default: '' }
      }
    }),
    (req, res, next) => {
      try {
        const result = webhookContractVerifier.validateContract(req.body);
        res.status(result.accepted ? 200 : 422).json({ ok: result.accepted, verification: result });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/history', requireRole(['admin', 'super_admin']), (_req, res) => {
    res.json({ ok: true, history: webhookContractVerifier.listHistory() });
  });

  return router;
}

module.exports = createWebhookContractsRouter;
