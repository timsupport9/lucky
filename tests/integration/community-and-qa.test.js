'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createStudyGroupsRouter = require('../../src/routes/study-groups');
const createCourseQaRouter = require('../../src/routes/course-qa');
const createEndorsementsRouter = require('../../src/routes/endorsements');
const createConsentRouter = require('../../src/routes/consent');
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
  app.use('/api/study-groups', createStudyGroupsRouter());
  app.use('/api/course-qa', createCourseQaRouter());
  app.use('/api/endorsements', createEndorsementsRouter());
  app.use('/api/consent', createConsentRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const u1 = signStatelessToken({ sub: 'u-101', role: 'user' }, 300);
    const u2 = signStatelessToken({ sub: 'u-102', role: 'user' }, 300);

    // Study group create & join
    const grpRes = await requestJson(port, 'POST', '/api/study-groups', {
      token: u1,
      body: { title: 'SQL Deep Dive', topic: 'Indexing & Query Plans' }
    });
    assert.strictEqual(grpRes.status, 201);

    const joinRes = await requestJson(port, 'POST', `/api/study-groups/${grpRes.body.group.id}/join`, {
      token: u2
    });
    assert.strictEqual(joinRes.status, 200);
    assert.strictEqual(joinRes.body.memberCount, 2);

    // Course Q&A question, answer & upvote
    const qRes = await requestJson(port, 'POST', '/api/course-qa/crs-1/questions', {
      token: u1,
      body: { question: 'When should we use a partial index?' }
    });
    assert.strictEqual(qRes.status, 201);

    const ansRes = await requestJson(port, 'POST', `/api/course-qa/crs-1/questions/${qRes.body.item.id}/answers`, {
      token: u2,
      body: { answer: 'When queries consistently filter on a subset of rows.' }
    });
    assert.strictEqual(ansRes.status, 201);

    // Endorsement & consent history
    const endRes = await requestJson(port, 'POST', '/api/endorsements', {
      token: u2,
      body: { recipientId: 'u-101', skill: 'PostgreSQL', comment: 'Great study partner' }
    });
    assert.strictEqual(endRes.status, 201);

    const cRes = await requestJson(port, 'POST', '/api/consent/me', {
      token: u1,
      body: { purpose: 'analytics_telemetry', granted: true }
    });
    assert.strictEqual(cRes.status, 201);

    console.log('PASS: community-and-qa.test.js');
  } finally {
    server.close();
  }
}

runTests();
