'use strict';

const assert = require('assert');
const { EscrowLedger } = require('../../src/lib/escrow');
const { CircuitBreaker } = require('../../src/lib/circuit-breaker');
const { SearchIndex } = require('../../src/lib/search-index');

async function runTests() {
  // Escrow hold & release lifecycle
  const ledger = new EscrowLedger();
  const hold = ledger.createHold({
    payerId: 'u-1',
    payeeId: 'e-2',
    amount: 2000,
    currency: 'KES',
    referenceType: 'consultation',
    referenceId: 'cns-1'
  });
  assert.strictEqual(hold.status, 'held');
  const released = ledger.releaseHold(hold.id, 'admin-1');
  assert.strictEqual(released.status, 'released');

  // Circuit breaker open after threshold failures
  const breaker = new CircuitBreaker({ failureThreshold: 2, resetTimeoutMs: 60000 });
  for (let i = 0; i < 2; i++) {
    await assert.rejects(() => breaker.execute(async () => { throw new Error('upstream fail'); }));
  }
  assert.strictEqual(breaker.state, 'OPEN');
  await assert.rejects(
    () => breaker.execute(async () => 'ok'),
    (err) => err.code === 'CIRCUIT_OPEN' && err.statusCode === 503
  );

  // Search index test
  const idx = new SearchIndex();
  idx.indexDocuments('courses', [{ id: 'c1', title: 'Distributed Systems', category: 'Engineering' }]);
  const found = idx.search({ q: 'distributed', type: 'courses' });
  assert.strictEqual(found.total, 1);

  console.log('PASS: escrow-and-circuit.test.js');
}

runTests();
