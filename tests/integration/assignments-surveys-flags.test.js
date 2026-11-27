'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createAssignmentsRouter = require('../../src/routes/assignments');
const createSurveysRouter = require('../../src/routes/surveys');
const createBookmarksRouter = require('../../src/routes/bookmarks');
const createFeatureFlagsRouter = require('../../src/routes/feature-flags');
const createCatalogSearchRouter = require('../../src/routes/catalog-search');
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
  app.use('/api/assignments', createAssignmentsRouter());
  app.use('/api/surveys', createSurveysRouter());
  app.use('/api/bookmarks', createBookmarksRouter());
  app.use('/api/feature-flags', createFeatureFlagsRouter());
  app.use('/api/catalog-search', createCatalogSearchRouter({ seedDefault: true }));
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const expertToken = signStatelessToken({ sub: 'exp-9', role: 'expert' }, 300);
    const learnerToken = signStatelessToken({ sub: 'lrn-9', role: 'user' }, 300);
    const adminToken = signStatelessToken({ sub: 'adm-9', role: 'admin' }, 300);

    // Assignment create, submit & grade
    const asgRes = await requestJson(port, 'POST', '/api/assignments', {
      token: expertToken,
      body: { title: 'API Design Lab', courseId: 'crs-node', maxPoints: 50 }
    });
    assert.strictEqual(asgRes.status, 201);

    const subRes = await requestJson(port, 'POST', `/api/assignments/${asgRes.body.assignment.id}/submit`, {
      token: learnerToken,
      body: { content: 'https://github.com/example/api-lab' }
    });
    assert.strictEqual(subRes.status, 201);

    const grdRes = await requestJson(port, 'POST', `/api/assignments/${asgRes.body.assignment.id}/grade`, {
      token: expertToken,
      body: { userId: 'lrn-9', score: 45, feedback: 'Clean error handling' }
    });
    assert.strictEqual(grdRes.status, 200);
    assert.strictEqual(grdRes.body.submission.status, 'graded');

    // Survey response
    const srvRes = await requestJson(port, 'POST', '/api/surveys/srv-nps-default/respond', {
      token: learnerToken,
      body: { score: 9, comment: 'Smooth workflow' }
    });
    assert.strictEqual(srvRes.status, 201);

    // Bookmarks
    const bmkRes = await requestJson(port, 'POST', '/api/bookmarks', {
      token: learnerToken,
      body: { title: 'PostgreSQL Indexing', targetType: 'course', targetId: 'crs-pg', tags: ['sql'] }
    });
    assert.strictEqual(bmkRes.status, 201);

    // Feature flag toggle (non-admin forbidden, admin allowed)
    const forbidFlag = await requestJson(port, 'PUT', '/api/feature-flags/escrow_auto_release', {
      token: learnerToken,
      body: { enabled: true }
    });
    assert.strictEqual(forbidFlag.status, 403);

    const allowFlag = await requestJson(port, 'PUT', '/api/feature-flags/escrow_auto_release', {
      token: adminToken,
      body: { enabled: true }
    });
    assert.strictEqual(allowFlag.status, 200);
    assert.strictEqual(allowFlag.body.flag.enabled, true);

    // Catalog search
    const srchRes = await requestJson(port, 'GET', '/api/catalog-search?q=postgres');
    assert.strictEqual(srchRes.status, 200);
    assert.strictEqual(srchRes.body.total, 1);

    console.log('PASS: assignments-surveys-flags.test.js');
  } finally {
    server.close();
  }
}

runTests();
