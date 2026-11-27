'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createLiveRoomsRouter = require('../../src/routes/live-rooms');
const createRichAssessmentsRouter = require('../../src/routes/rich-assessments');
const createVerifiableCredentialsRouter = require('../../src/routes/verifiable-credentials');
const { errorHandler } = require('../../src/lib/errors');

function attachUser(req, _res, next) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    const check = verifyStatelessToken(auth.slice(7));
    if (check.valid) {
      req.user = { id: check.payload.sub, role: check.payload.role || 'user', name: 'Test User' };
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
  app.use('/api/live-rooms', createLiveRoomsRouter());
  app.use('/api/rich-assessments', createRichAssessmentsRouter());
  app.use('/api/verifiable-credentials', createVerifiableCredentialsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  const expertToken = signStatelessToken({ sub: 'exp_200', role: 'expert' });
  const userToken = signStatelessToken({ sub: 'usr_200', role: 'user' });

  try {
    // 1. Live room + whiteboard + transcript
    const createdRoom = await reqJson(port, 'POST', '/api/live-rooms', {
      token: expertToken,
      body: { consultationId: 'c_88', provider: 'livekit' }
    });
    assert.strictEqual(createdRoom.status, 201);
    const roomId = createdRoom.body.room.id;

    const joinTok = await reqJson(port, 'POST', `/api/live-rooms/${roomId}/token`, { token: userToken });
    assert.strictEqual(joinTok.status, 200);
    assert.ok(joinTok.body.token);

    const wbPatch = await reqJson(port, 'PATCH', `/api/live-rooms/${roomId}/whiteboard`, {
      token: expertToken,
      body: { sharedNotes: '# Agenda\n1. System design' }
    });
    assert.strictEqual(wbPatch.status, 200);

    // 2. Rich assessment
    const createdAsm = await reqJson(port, 'POST', '/api/rich-assessments', {
      token: expertToken,
      body: {
        title: 'Security Quiz',
        questions: [{ id: 'q1', type: 'mcq', prompt: '2+2?', options: ['3', '4'], correctAnswer: '4', points: 10 }]
      }
    });
    assert.strictEqual(createdAsm.status, 201);

    const startAtt = await reqJson(port, 'POST', `/api/rich-assessments/${createdAsm.body.assessment.id}/attempts`, {
      token: userToken
    });
    assert.strictEqual(startAtt.status, 201);

    const subAtt = await reqJson(port, 'POST', `/api/rich-assessments/attempts/${startAtt.body.attempt.id}/submit`, {
      token: userToken,
      body: { answers: { q1: '4' } }
    });
    assert.strictEqual(subAtt.status, 200);
    assert.strictEqual(subAtt.body.submission.passed, true);

    // 3. Verifiable credential issue + verify
    const issued = await reqJson(port, 'POST', '/api/verifiable-credentials/issue', {
      token: expertToken,
      body: {
        userId: 'usr_200',
        recipientName: 'Learner Two',
        courseOrProgrammeId: 'crs_sec_1',
        title: 'Security Specialist'
      }
    });
    assert.strictEqual(issued.status, 201);

    const verified = await reqJson(
      port,
      'GET',
      `/api/verifiable-credentials/verify/${issued.body.credential.proofHash}`
    );
    assert.strictEqual(verified.status, 200);
    assert.strictEqual(verified.body.valid, true);

    console.log('package2-routes.test.js passed');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
