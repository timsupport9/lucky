'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createCustomDomainsRouter = require('../../src/routes/custom-domains');
const createPayoutReconciliationRouter = require('../../src/routes/payout-reconciliation');
const createE2EReadinessRouter = require('../../src/routes/e2e-readiness');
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
  app.use('/api/custom-domains', createCustomDomainsRouter());
  app.use('/api/payout-reconciliation', createPayoutReconciliationRouter());
  app.use('/api/e2e-readiness', createE2EReadinessRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const adminToken = signStatelessToken({ sub: 'adm_600', role: 'admin' });
  const instAdminToken = signStatelessToken({ sub: 'inst_adm_600', role: 'institution_admin' });

  try {
    // 1. Register + verify custom domain + resolve host
    const regRes = await reqJson(port, 'POST', '/api/custom-domains', {
      token: instAdminToken,
      body: { institutionId: 'inst_600', hostname: 'portal.example-uni.org' }
    });
    assert.strictEqual(regRes.status, 201);

    const verRes = await reqJson(port, 'POST', '/api/custom-domains/verify', {
      token: instAdminToken,
      body: {
        hostname: 'portal.example-uni.org',
        dnsTxtRecords: [regRes.body.domain.verificationToken]
      }
    });
    assert.strictEqual(verRes.status, 200);
    assert.strictEqual(verRes.body.verified, true);

    const resHost = await reqJson(port, 'GET', '/api/custom-domains/resolve?host=portal.example-uni.org');
    assert.strictEqual(resHost.status, 200);
    assert.strictEqual(resHost.body.tenant.institutionId, 'inst_600');

    // 2. Payout reconciliation
    const recRes = await reqJson(port, 'POST', '/api/payout-reconciliation/reconcile', {
      token: adminToken,
      body: {
        currency: 'KES',
        entries: [{ payoutId: 'po_1', expectedAmount: 2500, settledAmount: 2500 }]
      }
    });
    assert.strictEqual(recRes.status, 201);
    assert.strictEqual(recRes.body.run.status, 'balanced');

    // 3. E2E readiness suite
    const e2eRes = await reqJson(port, 'POST', '/api/e2e-readiness/run', {
      token: adminToken,
      body: { suiteName: 'integration-smoke' }
    });
    assert.strictEqual(e2eRes.status, 201);
    assert.strictEqual(e2eRes.body.report.status, 'passed');

    console.log('package6-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
