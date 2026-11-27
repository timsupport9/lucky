'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createExportRouter = require('../../src/routes/export');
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

function request(port, method, path, token = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => resolve({ status: res.statusCode, raw }));
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  const app = express();
  app.use(attachUser);
  app.use('/api/export', createExportRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const userToken = signStatelessToken({ sub: 'u-1', role: 'user' }, 300);
    const adminToken = signStatelessToken({ sub: 'a-1', role: 'admin' }, 300);

    // Regular user cannot export admin audit logs (403)
    const forbidden = await request(port, 'GET', '/api/export/audit-logs?format=json', userToken);
    assert.strictEqual(forbidden.status, 403);

    // Admin can export audit logs (200)
    const allowed = await request(port, 'GET', '/api/export/audit-logs?format=json', adminToken);
    assert.strictEqual(allowed.status, 200);

    console.log('PASS: rbac-and-ownership.test.js');
  } finally {
    server.close();
  }
}

runTests();
