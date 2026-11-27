'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { limiters } = require('../lib/rate-limit');
const { ConflictError, NotFoundError } = require('../lib/errors');
const logger = require('../lib/logger');

const intentStore = new Map(); // In-memory fallback ledger when DB is not attached
const idempotencyStore = new Map();

function createPaymentsRouter({ db = null } = {}) {
  const router = express.Router();

  router.post(
    '/intents',
    requireAuth,
    limiters.financial.middleware(),
    validateMiddleware({
      body: {
        amount: { type: 'number', required: true, min: 1 },
        currency: { type: 'string', default: 'KES', enum: ['KES', 'USD', 'EUR', 'GBP'] },
        provider: { type: 'string', required: true, enum: ['mpesa', 'stripe', 'paypal', 'wallet'] },
        purpose: { type: 'string', required: true, enum: ['wallet_topup', 'course_purchase', 'consultation_booking'] },
        referenceId: { type: 'string', maxLength: 120 },
        phoneNumber: { type: 'string', maxLength: 25 }
      }
    }),
    async (req, res, next) => {
      try {
        const idemKey = req.headers['idempotency-key'];
        if (idemKey) {
          const cacheKey = `${req.user.id}:${idemKey}`;
          if (idempotencyStore.has(cacheKey)) {
            return res.status(200).json(idempotencyStore.get(cacheKey));
          }
        }

        const intentId = `pi_${crypto.randomBytes(12).toString('hex')}`;
        const intent = {
          id: intentId,
          userId: req.user.id,
          amount: req.body.amount,
          currency: req.body.currency,
          provider: req.body.provider,
          purpose: req.body.purpose,
          referenceId: req.body.referenceId || null,
          status: 'pending',
          checkoutUrl: `/checkout/${intentId}`,
          createdAt: new Date().toISOString()
        };

        if (db && typeof db.query === 'function') {
          await db.query(
            `INSERT INTO payment_intents (id, user_id, amount, currency, provider, purpose, reference_id, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [intent.id, intent.userId, intent.amount, intent.currency, intent.provider, intent.purpose, intent.referenceId, intent.status]
          ).catch(() => {
            intentStore.set(intentId, intent);
          });
        } else {
          intentStore.set(intentId, intent);
        }

        const responseBody = { ok: true, intent };
        if (idemKey) {
          idempotencyStore.set(`${req.user.id}:${idemKey}`, responseBody);
        }

        logger.info('payment_intent_created', { intentId, userId: req.user.id, provider: intent.provider, amount: intent.amount });
        return res.status(201).json(responseBody);
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get('/intents/:id', requireAuth, async (req, res, next) => {
    try {
      const intent = intentStore.get(req.params.id);
      if (!intent) {
        throw new NotFoundError('Payment intent not found');
      }
      if (String(intent.userId) !== String(req.user.id)) {
        throw new ConflictError('Payment intent belongs to another user');
      }
      return res.json({ ok: true, intent });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createPaymentsRouter;
