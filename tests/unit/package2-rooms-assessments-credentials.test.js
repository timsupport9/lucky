'use strict';

const assert = require('assert');
const { LiveRoomEngine } = require('../../src/lib/live-room-engine');
const { RichAssessmentEngine } = require('../../src/lib/rich-assessments');
const { VerifiableCredentialRegistry } = require('../../src/lib/verifiable-credentials');

function run() {
  // 1. Live room + whiteboard + transcript recap
  const rooms = new LiveRoomEngine({ signingSecret: 'test-secret' });
  const room = rooms.createOrGetRoom({ consultationId: 'cons_501', hostId: 'exp_1', title: 'Architecture Review' });
  const tok = rooms.mintParticipantToken({ roomId: room.id, userId: 'usr_9', userName: 'Amina' });
  assert.strictEqual(tok.token.split('.').length, 3);

  const wb = rooms.updateWhiteboard(room.id, {
    actorId: 'exp_1',
    appendElement: { type: 'box', label: 'API Gateway' },
    sharedNotes: '# Notes\n- Review rate limiting'
  });
  assert.strictEqual(wb.revision, 2);

  rooms.appendTranscriptSegment(room.id, {
    speakerId: 'exp_1',
    speakerName: 'Dr. Kamau',
    startOffsetSec: 12,
    text: 'Action item: submit updated schema by Friday.'
  });
  const recap = rooms.generateRecapSummary(room.id);
  assert.strictEqual(recap.actionItems.length, 1);

  // 2. Rich assessments: randomized pool, attempt limits, auto-grading
  const assessments = new RichAssessmentEngine();
  const asm = assessments.createAssessment({
    authorId: 'exp_1',
    title: 'Distributed Systems Exam',
    maxAttempts: 1,
    drawCount: 2,
    questions: [
      { id: 'q1', type: 'mcq', prompt: 'CAP theorem stands for?', options: ['A', 'B'], correctAnswer: 'A', points: 10 },
      { id: 'q2', type: 'code', prompt: 'Write idempotency key check', expectedKeywords: ['idempotency', 'return'], points: 10 }
    ]
  });
  const started = assessments.startAttempt(asm.id, 'usr_9');
  assert.strictEqual(started.questions.length, 2);
  assert.throws(() => assessments.startAttempt(asm.id, 'usr_9'), /Maximum attempts/);

  const sub = assessments.submitAttempt(started.attempt.id, 'usr_9', {
    answers: { q1: 'A', q2: 'if (seen(idempotencyKey)) return cached;' }
  });
  assert.strictEqual(sub.passed, true);
  assert.strictEqual(sub.scorePercent, 100);

  // 3. Verifiable credentials + revocation
  const creds = new VerifiableCredentialRegistry({ signingSecret: 'cert-secret' });
  const issued = creds.issueCredential({
    userId: 'usr_9',
    recipientName: 'Amina Noor',
    courseOrProgrammeId: 'prog_cloud_1',
    title: 'Cloud Architecture Specialist',
    skills: ['AWS', 'Kubernetes'],
    scorePercent: 95
  });
  assert.strictEqual(creds.verify(issued.proofHash).valid, true);

  creds.revoke(issued.proofHash, 'Issued in error');
  const afterRevoke = creds.verify(issued.proofHash);
  assert.strictEqual(afterRevoke.valid, false);
  assert.strictEqual(afterRevoke.status, 'revoked');

  console.log('package2-rooms-assessments-credentials.test.js passed');
}

run();
