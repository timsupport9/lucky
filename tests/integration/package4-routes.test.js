'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createObservabilityOpsRouter = require('../../src/routes/observability-ops');
const createReferralAttributionRouter = require('../../src/routes/referral-attribution');
const createCourseDripRouter = require('../../src/routes/course-drip');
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
  app.use('/api/observability-ops', createObservabilityOpsRouter());
  app.use('/api/referral-attribution', createReferralAttributionRouter());
  app.use('/api/course-drip', createCourseDripRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const adminToken = signStatelessToken({ sub: 'adm_400', role: 'admin' });
  const expertToken = signStatelessToken({ sub: 'exp_400', role: 'expert' });
  const userToken = signStatelessToken({ sub: 'usr_400', role: 'user' });

  try {
    // 1. Observability span + backup drill
    const spanRes = await reqJson(port, 'POST', '/api/observability-ops/spans', {
      token: userToken,
      body: { routePath: '/api/test', method: 'GET', statusCode: 200, durationMs: 25 }
    });
    assert.strictEqual(spanRes.status, 201);

    const drillRes = await reqJson(port, 'POST', '/api/observability-ops/backups/drill', {
      token: adminToken,
      body: { targetScope: 'full_platform' }
    });
    assert.strictEqual(drillRes.status, 201);
    assert.strictEqual(drillRes.body.report.status, 'passed');

    // 2. Referral code + attribution + qualify
    const myCode = await reqJson(port, 'GET', '/api/referral-attribution/my-code', { token: userToken });
    assert.strictEqual(myCode.status, 200);

    const attr = await reqJson(port, 'POST', '/api/referral-attribution/attribute', {
      body: { referralCode: myCode.body.referralCode, refereeId: 'usr_401', referrerIp: '1.1.1.1', refereeIp: '2.2.2.2' }
    });
    assert.strictEqual(attr.status, 201);

    // 3. Course drip rule + completion + access check
    const ruleRes = await reqJson(port, 'PUT', '/api/course-drip/crs_99/modules/m2/rule', {
      token: expertToken,
      body: { prerequisiteModuleIds: ['m1'], dripDelayDays: 0 }
    });
    assert.strictEqual(ruleRes.status, 200);

    await reqJson(port, 'POST', '/api/course-drip/crs_99/modules/m1/complete', { token: userToken });
    const accessRes = await reqJson(port, 'GET', '/api/course-drip/crs_99/modules/m2/access', { token: userToken });
    assert.strictEqual(accessRes.status, 200);
    assert.strictEqual(accessRes.body.allowed, true);

    console.log('package4-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
