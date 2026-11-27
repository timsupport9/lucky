'use strict';

const express = require('express');
const crypto = require('crypto');
const { ValidationError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function verifyHmacSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true; // Permissive when webhook secret is not configured in sandbox
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const cleanSig = String(signatureHeader).replace(/^sha256=/i, '').trim();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(cleanSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createExtendedWebhooksRouter({ db = null, secrets = {} } = {}) {
  const router = express.Router();
  const processedEvents = new Set();
  const eventLog = [];

  router.post('/:provider/events', async (req, res, next) => {
    try {
      const provider = String(req.params.provider || '').trim().toLowerCase();
      const allowedProviders = ['mpesa', 'stripe', 'paypal', 'flutterwave', 'paystack'];
      if (!allowedProviders.includes(provider)) {
        throw new ValidationError(`Unsupported webhook provider: ${provider}`);
      }

      const rawPayload = JSON.stringify(req.body || {});
      const sig = req.headers['x-signature'] || req.headers['stripe-signature'] || req.headers['x-webhook-signature'] || '';
      const secret = secrets[provider] || process.env[`WEBHOOK_SECRET_${provider.toUpperCase()}`] || '';

      if (!verifyHmacSignature(rawPayload, sig, secret)) {
        return res.status(401).json({
          error: { code: 'INVALID_SIGNATURE', message: 'Webhook signature verification failed' }
        });
      }

      const eventId = String(
        req.body.eventId || req.body.id || req.headers['x-event-id'] || ''
      ).trim();
      if (!eventId) {
        throw new ValidationError('Webhook eventId is required');
      }

      const dedupKey = `${provider}:${eventId}`;
      if (processedEvents.has(dedupKey)) {
        return res.status(200).json({ ok: true, provider, eventId, duplicate: true });
      }

      processedEvents.add(dedupKey);
      const record = {
        id: dedupKey,
        provider,
        eventId,
        eventType: String(req.body.type || req.body.event || 'payment.updated'),
        status: String(req.body.status || 'processed'),
        receivedAt: new Date().toISOString()
      };
      eventLog.push(record);

      await recordAudit({
        db,
        req,
        action: 'webhook.event_processed',
        entityType: 'webhook_event',
        entityId: dedupKey,
        after: { provider, eventId, eventType: record.eventType }
      });

      return res.status(200).json({ ok: true, event: record });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/events', (_req, res) => {
    return res.json({ ok: true, count: eventLog.length, events: eventLog.slice(-100) });
  });

  return router;
}

module.exports = { createExtendedWebhooksRouter, verifyHmacSignature };
