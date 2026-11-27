'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createPortfolioRouter = require('../../src/routes/portfolio');
const createApiKeysRouter = require('../../src/routes/api-keys');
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
  app.use('/api/portfolio', createPortfolioRouter());
  app.use('/api/api-keys', createApiKeysRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const token = signStatelessToken({ sub: 'u-portfolio-1', role: 'user' }, 300);

    // Create & list portfolio item
    const createdPrt = await requestJson(port, 'POST', '/api/portfolio', {
      token,
      body: { title: 'Capstone API', summary: 'Built REST & webhook service' }
    });
    assert.strictEqual(createdPrt.status, 201);

    const listedPrt = await requestJson(port, 'GET', '/api/portfolio', { token });
    assert.strictEqual(listedPrt.status, 200);
    assert.strictEqual(listedPrt.body.items.length, 1);

    // Create & revoke API key
    const createdKey = await requestJson(port, 'POST', '/api/api-keys', {
      token,
      body: { name: 'CI Reader', scopes: ['read:courses'] }
    });
    assert.strictEqual(createdKey.status, 201);
    assert.ok(String(createdKey.body.key.secret).startsWith('eh_live_'));

    const revokedKey = await requestJson(port, 'DELETE', `/api/api-keys/${createdKey.body.key.id}`, { token });
    assert.strictEqual(revokedKey.status, 200);
    assert.strictEqual(revokedKey.body.revoked, true);

    console.log('PASS: portfolio-and-apikeys.test.js');
  } finally {
    server.close();
  }
}

runTests();
