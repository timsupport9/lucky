'use strict';

const assert = require('assert');
const { NotificationDigestEngine } = require('../../src/lib/notification-digests');
const { InstitutionalReportScheduler } = require('../../src/lib/institutional-report-scheduler');
const { WebhookContractVerifier } = require('../../src/lib/webhook-contract-verifier');

function run() {
  // 1. Notification digest queuing & flush
  const digests = new NotificationDigestEngine();
  digests.setPreferences('usr_501', { frequency: 'daily', channels: ['email'] });
  digests.enqueueEvent({ userId: 'usr_501', title: 'Consultation Confirmed', body: 'Tomorrow at 10:00 EAT' });
  digests.enqueueEvent({ userId: 'usr_501', title: 'New Course Module', body: 'Module 3 is now available' });
  const flushed = digests.flushDigestForUser('usr_501');
  assert.strictEqual(flushed.itemCount, 2);

  const secondFlush = digests.flushDigestForUser('usr_501');
  assert.strictEqual(secondFlush.itemCount, 0);

  // 2. Institutional scheduled report generation & CSV rendering
  const repSched = new InstitutionalReportScheduler();
  const sched = repSched.createSchedule({
    institutionId: 'inst_501',
    reportName: 'Cohort Completion Export',
    cadence: 'weekly',
    format: 'csv',
    dataset: [
      { trainee: 'Amina Mwangi', score: 88 },
      { trainee: 'Brian Ochieng', score: 94 }
    ]
  });
  const delivery = repSched.runScheduleNow(sched.id);
  assert.strictEqual(delivery.rowCount, 2);
  assert.ok(delivery.content.includes('Amina Mwangi,88'));

  // 3. Webhook contract verification + idempotency replay detection
  const whv = new WebhookContractVerifier();
  const secret = 'whsec_test_123';
  const payload = { id: 'evt_1', type: 'payment_intent.succeeded', data: { amount: 1500 } };
  const sig = whv.signPayload(JSON.stringify(payload), secret);

  const first = whv.validateContract({
    provider: 'stripe',
    payload,
    idempotencyKey: 'idem_evt_1',
    signature: sig,
    secret
  });
  assert.strictEqual(first.accepted, true);

  const replay = whv.validateContract({
    provider: 'stripe',
    payload,
    idempotencyKey: 'idem_evt_1',
    signature: sig,
    secret
  });
  assert.strictEqual(replay.replayBlocked, true);
  assert.strictEqual(replay.accepted, false);

  console.log('package5-digests-reports-webhooks.test.js passed');
}

run();
