'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createLearningPathsRouter = require('../../src/routes/learning-paths');
const createInvoicesRouter = require('../../src/routes/invoices');
const { errorHandler } = require('../../src/lib/errors');

function attachUser(req, _res, next) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const check = verifyStatelessToken(auth.slice(7));
    if (check.valid) {
      req.user = { id: check.payload.sub, role: check.payload.role || 'user' };
    }
  }
  next();
}

function requestJson(port, method, path, { token = null, body = null } = {}) {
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
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
          }
        )
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') }));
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
  app.use(attachUser);
  app.use('/api/learning-paths', createLearningPathsRouter());
  app.use('/api/invoices', createInvoicesRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const token = signStatelessToken({ sub: 'u-lp-1', role: 'user' }, 300);

    // Complete a step in seeded track
    const stepRes = await requestJson(port, 'POST', '/api/learning-paths/lp-fullstack/steps/st-1/complete', {
      token
    });
    assert.strictEqual(stepRes.status, 200);
    assert.strictEqual(stepRes.body.completedCount, 1);
    assert.strictEqual(stepRes.body.progressPct, 33);

    // Issue invoice with WELCOME10 promo code
    const invRes = await requestJson(port, 'POST', '/api/invoices', {
      token,
      body: { amount: 2000, currency: 'KES', promoCode: 'WELCOME10', description: 'Course Bundle' }
    });
    assert.strictEqual(invRes.status, 201);
    assert.strictEqual(invRes.body.invoice.discountAmount, 200);
    assert.strictEqual(invRes.body.invoice.totalAmount, 1800);

    console.log('PASS: learning-paths-and-invoices.test.js');
  } finally {
    server.close();
  }
}

runTests();
