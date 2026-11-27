'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

const PROVIDER_SCHEMAS = {
  stripe: ['id', 'type', 'data'],
  mpesa: ['eventId', 'status', 'amount'],
  paystack: ['event', 'data'],
  flutterwave: ['event', 'data']
};

class WebhookContractVerifier {
  constructor() {
    this.seenIdempotencyKeys = new Set();
    this.verificationHistory = [];
  }

  signPayload(rawPayload, secret) {
    return crypto.createHmac('sha256', String(secret)).update(String(rawPayload)).digest('hex');
  }

  verifySignature(rawPayload, signatureHeader, secret) {
    if (!secret || !signatureHeader) return false;
    const expected = this.signPayload(rawPayload, secret);
    const cleanSig = String(signatureHeader).replace(/^sha256=/i, '').trim();
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(cleanSig, 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  validateContract({ provider, payload = {}, idempotencyKey = null, signature = '', secret = '' }) {
    const prov = String(provider || '').trim().toLowerCase();
    if (!PROVIDER_SCHEMAS[prov]) {
      throw new ValidationError(`Unsupported contract provider: ${provider}`);
    }

    const requiredFields = PROVIDER_SCHEMAS[prov];
    const missingFields = requiredFields.filter((f) => payload[f] === undefined || payload[f] === null);
    const schemaValid = missingFields.length === 0;

    const rawStr = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const signatureValid = this.verifySignature(rawStr, signature, secret);

    let replayBlocked = false;
    if (idempotencyKey) {
      const key = `${prov}:${String(idempotencyKey).trim()}`;
      if (this.seenIdempotencyKeys.has(key)) {
        replayBlocked = true;
      } else {
        this.seenIdempotencyKeys.add(key);
      }
    }

    const record = {
      id: `whc_${crypto.randomBytes(8).toString('hex')}`,
      provider: prov,
      eventType: String(payload.type || payload.event || payload.status || 'webhook.event'),
      schemaValid,
      missingFields,
      signatureValid,
      idempotencyKey: idempotencyKey || null,
      replayBlocked,
      accepted: schemaValid && signatureValid && !replayBlocked,
      verifiedAt: new Date().toISOString()
    };

    this.verificationHistory.push(record);
    return record;
  }

  listHistory() {
    return this.verificationHistory.slice().reverse();
  }
}

const webhookContractVerifier = new WebhookContractVerifier();

module.exports = {
  PROVIDER_SCHEMAS,
  WebhookContractVerifier,
  webhookContractVerifier
};
