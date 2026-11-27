'use strict';

const assert = require('assert');
const { ObservabilityAndBackupManager } = require('../../src/lib/observability-and-backups');
const { ReferralAttributionEngine } = require('../../src/lib/referral-attribution');
const { CourseDripEngine } = require('../../src/lib/course-drip-engine');

function run() {
  // 1. Observability span alerts + backup drill
  const obs = new ObservabilityAndBackupManager({ latencyThresholdMs: 500 });
  obs.recordSpan({ routePath: '/api/slow', method: 'GET', statusCode: 200, durationMs: 900 });
  obs.recordSpan({ routePath: '/api/boom', method: 'POST', statusCode: 500, durationMs: 40 });
  const sum = obs.getSummary();
  assert.strictEqual(sum.totalSpans, 2);
  assert.strictEqual(sum.alertCount, 2);

  const drill = obs.runBackupRestoreDrill({ triggeredBy: 'adm_1' });
  assert.strictEqual(drill.status, 'passed');
  assert.ok(drill.verifiedTablesCount >= 5);

  // 2. Referral anti-abuse & qualification unlock
  const ref = new ReferralAttributionEngine({ rewardAmount: 500, currency: 'KES' });
  const code = ref.getOrCreateCode('usr_ref_1');
  assert.throws(
    () => ref.attributeSignup({ referralCode: code, refereeId: 'usr_ref_1' }),
    /Self-referral/i
  );

  const blocked = ref.attributeSignup({
    referralCode: code,
    refereeId: 'usr_bot_1',
    referrerIp: '10.0.0.1',
    refereeIp: '10.0.0.1'
  });
  assert.strictEqual(blocked.fraudFlagged, true);

  const validAttr = ref.attributeSignup({
    referralCode: code,
    refereeId: 'usr_real_1',
    referrerIp: '10.0.0.1',
    refereeIp: '10.0.0.2'
  });
  assert.strictEqual(validAttr.fraudFlagged, false);
  const unlocked = ref.qualifyFirstBookingOrEnrollment('usr_real_1');
  assert.strictEqual(unlocked.rewardStatus, 'unlocked');

  // 3. Course drip & prerequisites
  const drip = new CourseDripEngine();
  drip.setModuleRule({
    courseId: 'crs_1',
    moduleId: 'mod_2',
    prerequisiteModuleIds: ['mod_1'],
    dripDelayDays: 7
  });

  const enrolledIso = new Date().toISOString();
  const locked = drip.checkModuleAccess({
    userId: 'lrn_1',
    courseId: 'crs_1',
    moduleId: 'mod_2',
    enrolledAtIso: enrolledIso,
    nowMs: Date.now()
  });
  assert.strictEqual(locked.allowed, false);
  assert.strictEqual(locked.reasons.length, 2);

  drip.recordModuleCompletion('lrn_1', 'crs_1', 'mod_1');
  const after8Days = drip.checkModuleAccess({
    userId: 'lrn_1',
    courseId: 'crs_1',
    moduleId: 'mod_2',
    enrolledAtIso: enrolledIso,
    nowMs: Date.now() + 8 * 86400 * 1000
  });
  assert.strictEqual(after8Days.allowed, true);

  console.log('package4-observability-referrals-drip.test.js passed');
}

run();
