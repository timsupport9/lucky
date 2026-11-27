'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken } = require('../../src/lib/tokens');
const { verifyStatelessToken } = require('../../src/lib/tokens');
const createPaymentsRouter = require('../../src/routes/payments');
const createWebhooksRouter = require('../../src/routes/webhooks');
const { errorHandler } = require('../../src/lib/errors');

function attachTestUser(req, _res, next) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const check = verifyStatelessToken(auth.slice(7));
    if (check.valid) {
      req.user = { id: check.payload.sub, role: check.payload.role || 'user' };
    }
  }
  next();
}

function requestJson(port, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: Object.assign(
          {
            'Content-Type': 'application/json',
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
          },
          headers
        )
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const app = express();
  app.use(express.json());
  app.use(attachTestUser);
  app.use('/api/payments', createPaymentsRouter());
  app.use('/api/webhooks', createWebhooksRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    // Unauthenticated payment intent rejected with 401
    const unauth = await requestJson(port, 'POST', '/api/payments/intents', {
      body: { amount: 500, provider: 'mpesa', purpose: 'wallet_topup' }
    });
    assert.strictEqual(unauth.status, 401);

    // Authenticated idempotent payment intent
    const token = signStatelessToken({ sub: 'u-100', role: 'user' }, 300);
    const idemKey = 'idem-test-001';
    const r1 = await requestJson(port, 'POST', '/api/payments/intents', {
      headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': idemKey },
      body: { amount: 1500, currency: 'KES', provider: 'mpesa', purpose: 'wallet_topup' }
    });
    assert.strictEqual(r1.status, 201);

    const r2 = await requestJson(port, 'POST', '/api/payments/intents', {
      headers: { Authorization: `Bearer ${token}`, 'Idempotency-Key': idemKey },
      body: { amount: 1500, currency: 'KES', provider: 'mpesa', purpose: 'wallet_topup' }
    });
    assert.strictEqual(r2.status, 200);
    assert.strictEqual(r2.body.intent.id, r1.body.intent.id);

    // Webhook deduplication check
    const wh1 = await requestJson(port, 'POST', '/api/webhooks/stripe', {
      body: { eventId: 'evt_test_999', status: 'succeeded' }
    });
    assert.strictEqual(wh1.status, 200);
    assert.strictEqual(wh1.body.duplicate, undefined);

    const wh2 = await requestJson(port, 'POST', '/api/webhooks/stripe', {
      body: { eventId: 'evt_test_999', status: 'succeeded' }
    });
    assert.strictEqual(wh2.status, 200);
    assert.strictEqual(wh2.body.duplicate, true);

    console.log('PASS: wallet-and-payments.test.js');
  } finally {
    server.close();
  }
}

runTests();
