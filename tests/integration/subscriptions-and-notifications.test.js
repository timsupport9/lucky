'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createSubscriptionsRouter = require('../../src/routes/subscriptions');
const { NotificationDispatcher } = require('../../src/lib/notification-dispatcher');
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
  app.use('/api/subscriptions', createSubscriptionsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const token = signStatelessToken({ sub: 'u-sub-1', role: 'user' }, 300);

    // Default free plan
    const initRes = await requestJson(port, 'GET', '/api/subscriptions/me', { token });
    assert.strictEqual(initRes.status, 200);
    assert.strictEqual(initRes.body.subscription.plan, 'free');

    // Upgrade to learner_pro annual
    const subRes = await requestJson(port, 'POST', '/api/subscriptions/subscribe', {
      token,
      body: { plan: 'learner_pro', billingCycle: 'annual' }
    });
    assert.strictEqual(subRes.status, 201);
    assert.strictEqual(subRes.body.subscription.plan, 'learner_pro');
    assert.strictEqual(subRes.body.entitlements.prioritySupport, true);

    // Notification dispatcher flush
    const dispatcher = new NotificationDispatcher();
    dispatcher.enqueue({ userId: 'u-sub-1', channel: 'email', title: 'Welcome', body: 'Plan active' });
    const flushed = dispatcher.flush(10);
    assert.strictEqual(flushed.flushedCount, 1);
    assert.strictEqual(flushed.items[0].status, 'sent');

    console.log('PASS: subscriptions-and-notifications.test.js');
  } finally {
    server.close();
  }
}

runTests();
