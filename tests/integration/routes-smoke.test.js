'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const createHealthRouter = require('../../src/routes/health');
const createSearchRouter = require('../../src/routes/search');
const { errorHandler } = require('../../src/lib/errors');

function requestJson(port, method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path, method },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function runTests() {
  const app = express();
  app.use('/', createHealthRouter({ db: null }));
  app.use('/api/search', createSearchRouter({ demoStore: { courses: [{ id: 1, title: 'Node Architecture', category: 'Tech' }] } }));
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const health = await requestJson(port, 'GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ok');

    const ready = await requestJson(port, 'GET', '/ready');
    assert.strictEqual(ready.status, 200);

    const search = await requestJson(port, 'GET', '/api/search?q=Node');
    assert.strictEqual(search.status, 200);
    assert.strictEqual(search.body.results.courses.length, 1);

    console.log('PASS: routes-smoke.test.js');
  } finally {
    server.close();
  }
}

runTests();
