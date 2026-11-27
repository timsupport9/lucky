'use strict';

const assert = require('assert');
const { gradeAssessment } = require('../../src/lib/grading');
const { roundMoney, convertAmount, splitCommission } = require('../../src/lib/currency');
const { hashPassword, verifyPassword } = require('../../src/lib/crypto-hash');

function runTests() {
  // Grading test
  const graded = gradeAssessment(
    [
      { id: 'q1', points: 2, correctAnswer: 'Paris' },
      { id: 'q2', points: 3, correctAnswer: '42' }
    ],
    { q1: ' paris ', q2: '42' },
    70
  );
  assert.strictEqual(graded.earnedPoints, 5);
  assert.strictEqual(graded.totalPoints, 5);
  assert.strictEqual(graded.scorePct, 100);
  assert.strictEqual(graded.passed, true);

  // Currency & commission test
  assert.strictEqual(roundMoney(123.6, 'KES'), 124);
  const split = splitCommission(1000, 0.15, 'KES');
  assert.strictEqual(split.gross, 1000);
  assert.strictEqual(split.fee, 150);
  assert.strictEqual(split.net, 850);
  const usd = convertAmount(1290, 'KES', 'USD');
  assert.strictEqual(usd, 10);

  // Password hashing test
  const stored = hashPassword('SecretPass123!');
  assert.strictEqual(verifyPassword('SecretPass123!', stored), true);
  assert.strictEqual(verifyPassword('WrongPass', stored), false);

  console.log('PASS: grading-and-currency.test.js');
}

runTests();
