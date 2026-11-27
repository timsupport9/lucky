'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createWebhookQuarantineRouter = require('../../src/routes/webhook-quarantine');
const createTenantRateQuotasRouter = require('../../src/routes/tenant-rate-quotas');
const createReleaseManifestsRouter = require('../../src/routes/release-manifests');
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
  app.use('/api/webhook-quarantine', createWebhookQuarantineRouter());
  app.use('/api/tenant-rate-quotas', createTenantRateQuotasRouter());
  app.use('/api/release-manifests', createReleaseManifestsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const adminToken = signStatelessToken({ sub: 'adm_700', role: 'admin' });

  try {
    // 1. Quarantine webhook + resolve replay
    const qRes = await reqJson(port, 'POST', '/api/webhook-quarantine/quarantine', {
      token: adminToken,
      body: { provider: 'stripe', eventId: 'evt_q1', reason: 'bad_sig', payload: { id: 'evt_q1' } }
    });
    assert.strictEqual(qRes.status, 201);

    const resAct = await reqJson(port, 'POST', `/api/webhook-quarantine/${qRes.body.entry.id}/resolve`, {
      token: adminToken,
      body: { action: 'replay' }
    });
    assert.strictEqual(resAct.status, 200);
    assert.strictEqual(resAct.body.entry.status, 'replayed');

    // 2. Tenant rate quota set + consume
    const setQ = await reqJson(port, 'PUT', '/api/tenant-rate-quotas/ten_abc', {
      token: adminToken,
      body: { tier: 'standard', requestsPerMinute: 10, dailyQuota: 100 }
    });
    assert.strictEqual(setQ.status, 200);

    const consQ = await reqJson(port, 'POST', '/api/tenant-rate-quotas/ten_abc/consume', {
      token: adminToken,
      body: { cost: 2 }
    });
    assert.strictEqual(consQ.status, 200);
    assert.strictEqual(consQ.body.remainingDaily, 98);

    // 3. Release manifest publish
    const relRes = await reqJson(port, 'POST', '/api/release-manifests', {
      token: adminToken,
      body: { releaseTag: 'pkg7-rc1', environment: 'staging' }
    });
    assert.strictEqual(relRes.status, 201);
    assert.strictEqual(relRes.body.manifest.status, 'verified');

    console.log('package7-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
