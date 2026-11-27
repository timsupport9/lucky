'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createEnterpriseOnboardingRouter = require('../../src/routes/enterprise-onboarding');
const createMarketplaceMatchingRouter = require('../../src/routes/marketplace-matching');
const createDsarPrivacyRouter = require('../../src/routes/dsar-privacy');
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
  app.use('/api/enterprise-onboarding', createEnterpriseOnboardingRouter());
  app.use('/api/marketplace-matching', createMarketplaceMatchingRouter());
  app.use('/api/dsar-privacy', createDsarPrivacyRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const instAdminToken = signStatelessToken({ sub: 'inst_adm_1', role: 'institution_admin' });
  const userToken = signStatelessToken({ sub: 'usr_300', role: 'user' });

  try {
    // 1. SSO config + bulk import
    const ssoRes = await reqJson(port, 'PUT', '/api/enterprise-onboarding/sso/inst_a', {
      token: instAdminToken,
      body: { protocol: 'oidc', issuerUrl: 'https://auth.inst-a.edu', allowedDomains: ['inst-a.edu'] }
    });
    assert.strictEqual(ssoRes.status, 200);

    const bulkRes = await reqJson(port, 'POST', '/api/enterprise-onboarding/inst_a/bulk-import', {
      token: instAdminToken,
      body: { csvText: 'name,email,role\nAmina Ali,amina@inst-a.edu,user' }
    });
    assert.strictEqual(bulkRes.status, 201);
    assert.strictEqual(bulkRes.body.job.importedCount, 1);

    // 2. Marketplace matching + saved search + alert
    await reqJson(port, 'POST', '/api/marketplace-matching/saved-searches', {
      token: userToken,
      body: { label: 'AI Mentors', criteria: { skills: ['ai'] } }
    });
    const expUpsert = await reqJson(port, 'POST', '/api/marketplace-matching/experts', {
      token: instAdminToken,
      body: { expertId: 'exp_ai_1', displayName: 'Dr. Kariuki', skills: ['ai', 'ml'], hourlyRate: 4000 }
    });
    assert.strictEqual(expUpsert.status, 201);
    assert.strictEqual(expUpsert.body.triggeredAlerts.length, 1);

    // 3. DSAR export + erase
    const expDsar = await reqJson(port, 'POST', '/api/dsar-privacy/export', { token: userToken });
    assert.strictEqual(expDsar.status, 201);

    const eraDsar = await reqJson(port, 'POST', '/api/dsar-privacy/erase', { token: userToken });
    assert.strictEqual(eraDsar.status, 200);
    assert.strictEqual(eraDsar.body.request.requestType, 'erasure');

    console.log('package3-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
