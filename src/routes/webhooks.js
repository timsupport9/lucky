'use strict';

const express = require('express');
const crypto = require('crypto');
const logger = require('../lib/logger');
const { AuthenticationError, ValidationError } = require('../lib/errors');

const processedEvents = new Set();

function verifyHmacSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true; // Skip in unconfigured dev mode
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = String(signatureHeader).replace(/^sha256=/, '');
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function createWebhooksRouter({ onPaymentSettled = null } = {}) {
  const router = express.Router();

  router.post('/:provider', async (req, res, next) => {
    try {
      const provider = String(req.params.provider || '').toLowerCase();
      if (!['mpesa', 'stripe', 'paypal'].includes(provider)) {
        throw new ValidationError(`Unsupported webhook provider: ${provider}`);
      }

      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      const sig = req.headers['x-webhook-signature'] || req.headers['stripe-signature'] || '';
      const secret = process.env[`WEBHOOK_SECRET_${provider.toUpperCase()}`] || process.env.WEBHOOK_SECRET || '';

      if (!verifyHmacSignature(rawBody, sig, secret)) {
        throw new AuthenticationError('Invalid webhook signature');
      }

      const eventId = req.body.eventId || req.body.id || crypto.createHash('sha256').update(rawBody).digest('hex');
      const dedupeKey = `${provider}:${eventId}`;

      if (processedEvents.has(dedupeKey)) {
        return res.status(200).json({ received: true, duplicate: true });
      }
      processedEvents.add(dedupeKey);

      logger.info('webhook_received', { provider, eventId, type: req.body.type || 'payment.event' });

      if (typeof onPaymentSettled === 'function' && (req.body.status === 'succeeded' || req.body.type === 'payment.succeeded')) {
        await onPaymentSettled({ provider, eventId, payload: req.body });
      }

      return res.status(200).json({ received: true, eventId });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createWebhooksRouter;
