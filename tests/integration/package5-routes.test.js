'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createNotificationDigestsRouter = require('../../src/routes/notification-digests');
const createInstitutionalScheduledReportsRouter = require('../../src/routes/institutional-scheduled-reports');
const createWebhookContractsRouter = require('../../src/routes/webhook-contracts');
const { webhookContractVerifier } = require('../../src/lib/webhook-contract-verifier');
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

function reqJson(port, method, path, { token = null, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
        }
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

async function run() {
  const app = express();
  app.use(express.json());
  app.use(attachUser);
  app.use('/api/notification-digests', createNotificationDigestsRouter());
  app.use('/api/institutional-reports', createInstitutionalScheduledReportsRouter());
  app.use('/api/webhook-contracts', createWebhookContractsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const instAdminToken = signStatelessToken({ sub: 'inst_adm_5', role: 'institution_admin' });
  const userToken = signStatelessToken({ sub: 'usr_505', role: 'user' });

  try {
    // 1. Notification digest prefs + enqueue + flush
    const prefRes = await reqJson(port, 'PUT', '/api/notification-digests/preferences', {
      token: userToken,
      body: { frequency: 'daily', channels: ['in_app', 'email'] }
    });
    assert.strictEqual(prefRes.status, 200);

    const enqRes = await reqJson(port, 'POST', '/api/notification-digests/enqueue', {
      token: userToken,
      body: { title: 'Session Reminder', body: 'Starts in 1 hour' }
    });
    assert.strictEqual(enqRes.status, 201);

    const flushRes = await reqJson(port, 'POST', '/api/notification-digests/flush', {
      token: userToken,
      body: {}
    });
    assert.strictEqual(flushRes.status, 200);
    assert.strictEqual(flushRes.body.digest.itemCount, 1);

    // 2. Institutional scheduled report create + run
    const schedRes = await reqJson(port, 'POST', '/api/institutional-reports/inst_z/schedules', {
      token: instAdminToken,
      body: {
        reportName: 'Monthly Compliance Log',
        cadence: 'monthly',
        format: 'json',
        dataset: [{ id: 1, compliant: true }]
      }
    });
    assert.strictEqual(schedRes.status, 201);

    const runRes = await reqJson(
      port,
      'POST',
      `/api/institutional-reports/schedules/${schedRes.body.schedule.id}/run`,
      { token: instAdminToken, body: {} }
    );
    assert.strictEqual(runRes.status, 201);
    assert.strictEqual(runRes.body.delivery.rowCount, 1);

    // 3. Webhook contract verification
    const secret = 'contract_secret_xyz';
    const payload = { id: 'evt_99', type: 'charge.succeeded', data: { ok: true } };
    const sig = webhookContractVerifier.signPayload(JSON.stringify(payload), secret);

    const whRes = await reqJson(port, 'POST', '/api/webhook-contracts/verify', {
      body: { provider: 'stripe', payload, idempotencyKey: 'key_99', signature: sig, secret }
    });
    assert.strictEqual(whRes.status, 200);
    assert.strictEqual(whRes.body.ok, true);

    console.log('package5-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
