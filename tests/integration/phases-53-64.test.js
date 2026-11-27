'use strict';

const http = require('http');
const assert = require('assert');
const express = require('express');
const { signStatelessToken, verifyStatelessToken } = require('../../src/lib/tokens');
const createCertificatesEngineRouter = require('../../src/routes/certificates-engine');
const createDisputesRouter = require('../../src/routes/disputes');
const createStreaksRouter = require('../../src/routes/streaks');
const createCourseReviewsRouter = require('../../src/routes/course-reviews');
const createCohortAlertsRouter = require('../../src/routes/cohort-alerts');
const { translate, getSupportedLocales } = require('../../src/lib/i18n');
const { WebhookDeadLetterQueue } = require('../../src/lib/webhook-dlq');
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
  app.use('/api/cert-engine', createCertificatesEngineRouter());
  app.use('/api/disputes', createDisputesRouter());
  app.use('/api/streaks', createStreaksRouter());
  app.use('/api/course-reviews', createCourseReviewsRouter());
  app.use('/api/cohort-alerts', createCohortAlertsRouter());
  app.use(errorHandler);

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const expertToken = signStatelessToken({ sub: 'exp-53', role: 'expert' }, 300);
    const learnerToken = signStatelessToken({ sub: 'lrn-53', role: 'user' }, 300);
    const adminToken = signStatelessToken({ sub: 'adm-53', role: 'admin' }, 300);

    const certRes = await requestJson(port, 'POST', '/api/cert-engine/issue', {
      token: expertToken,
      body: { recipientId: 'lrn-53', recipientName: 'Amina Ochieng', programTitle: 'Systems Track', scorePct: 92 }
    });
    assert.strictEqual(certRes.status, 201);
    const code = certRes.body.certificate.code;

    const verifyRes = await requestJson(port, 'GET', `/api/cert-engine/verify/${code}`);
    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.body.valid, true);

    const dspRes = await requestJson(port, 'POST', '/api/disputes', {
      token: learnerToken,
      body: { referenceType: 'consultation', referenceId: 'cns-88', amount: 1500, currency: 'KES', reason: 'Session rescheduled' }
    });
    assert.strictEqual(dspRes.status, 201);

    const resDsp = await requestJson(port, 'POST', `/api/disputes/${dspRes.body.dispute.id}/resolve`, {
      token: adminToken,
      body: { decision: 'refunded_partial', refundAmount: 500, notes: 'Partial credit granted' }
    });
    assert.strictEqual(resDsp.status, 200);
    assert.strictEqual(resDsp.body.dispute.refundedAmount, 500);

    const actRes = await requestJson(port, 'POST', '/api/streaks/activity', {
      token: learnerToken,
      body: { activityDate: '2026-11-20', pointsDelta: 20 }
    });
    assert.strictEqual(actRes.status, 200);
    assert.strictEqual(actRes.body.state.currentStreakDays, 1);

    const revRes = await requestJson(port, 'POST', '/api/course-reviews/crs-101', {
      token: learnerToken,
      body: { rating: 5, comment: 'Clear labs and practical architecture' }
    });
    assert.strictEqual(revRes.status, 201);

    const alertRes = await requestJson(port, 'POST', '/api/cohort-alerts/coh-101/evaluate', {
      token: adminToken,
      body: {
        minCompletionPct: 70,
        learners: [
          { userId: 'u1', name: 'Alice', completionPct: 85 },
          { userId: 'u2', name: 'Brian', completionPct: 45 }
        ]
      }
    });
    assert.strictEqual(alertRes.status, 200);
    assert.strictEqual(alertRes.body.atRiskCount, 1);

    assert.strictEqual(translate('nav.courses', 'sw'), 'Kozi');
    assert.ok(getSupportedLocales().includes('en'));

    const dlq = new WebhookDeadLetterQueue({ maxAttempts: 3 });
    const failed = dlq.enqueueFailure({ targetUrl: 'https://example.test/wh', eventType: 'invoice.paid', errorMessage: '502' });
    const replayed = await dlq.replayOne(failed.id, async () => true);
    assert.strictEqual(replayed.ok, true);
    assert.strictEqual(replayed.item.status, 'delivered');

    console.log('PASS: phases-53-64.test.js');
  } finally {
    server.close();
  }
}

runTests();
