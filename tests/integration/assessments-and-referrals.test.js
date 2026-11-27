'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createAssessmentsRouter = require('../../src/routes/assessments');
const createReferralsRouter = require('../../src/routes/referrals');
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
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw || '{}') }));
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  const store = new Map([
    [
      'quiz-1',
      {
        id: 'quiz-1',
        title: 'Foundations Quiz',
        passingScorePct: 50,
        questions: [{ id: 'q1', prompt: '2+2?', options: ['3', '4'], correctAnswer: '4', points: 10 }]
      }
    ]
  ]);

  const app = express();
  app.use(express.json());
  app.use(attachUser);
  app.use('/api/assessments', createAssessmentsRouter({ assessmentsStore: store }));
  app.use('/api/referrals', createReferralsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const t1 = signStatelessToken({ sub: 'u-alice', role: 'user' }, 300);
    const t2 = signStatelessToken({ sub: 'u-bob', role: 'user' }, 300);

    // Fetch quiz without leaking answer key
    const qRes = await requestJson(port, 'GET', '/api/assessments/quiz-1', { token: t1 });
    assert.strictEqual(qRes.status, 200);
    assert.strictEqual(qRes.body.assessment.questions[0].correctAnswer, undefined);

    // Submit quiz
    const subRes = await requestJson(port, 'POST', '/api/assessments/quiz-1/submit', {
      token: t1,
      body: { answers: { q1: '4' } }
    });
    assert.strictEqual(subRes.status, 200);
    assert.strictEqual(subRes.body.result.passed, true);

    // Referral code & redemption
    const meRef = await requestJson(port, 'GET', '/api/referrals/me', { token: t1 });
    assert.strictEqual(meRef.status, 200);
    const redRes = await requestJson(port, 'POST', '/api/referrals/redeem', {
      token: t2,
      body: { code: meRef.body.code }
    });
    assert.strictEqual(redRes.status, 201);
    assert.strictEqual(redRes.body.redemption.rewardAmount, 250);

    console.log('PASS: assessments-and-referrals.test.js');
  } finally {
    server.close();
  }
}

runTests();
