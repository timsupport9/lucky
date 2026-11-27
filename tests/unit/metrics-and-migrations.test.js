'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { MetricsRegistry } = require('../../src/lib/metrics');
const { listMigrationFiles, applyMigrations } = require('../../scripts/run-migrations');

async function runTests() {
  const reg = new MetricsRegistry();
  reg.increment('orders_created', 2, { currency: 'KES' });
  reg.observeTiming('db_query_ms', 12);
  reg.observeTiming('db_query_ms', 28);

  const snap = reg.snapshot();
  assert.strictEqual(snap.counters['orders_created{currency=KES}'], 2);
  assert.strictEqual(snap.timings.db_query_ms.count, 2);
  assert.strictEqual(snap.timings.db_query_ms.avgMs, 20);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eh-mig-'));
  try {
    fs.writeFileSync(path.join(tmpDir, '001_init.sql'), 'SELECT 1;');
    fs.writeFileSync(path.join(tmpDir, '002_next.sql'), 'SELECT 2;');
    const files = listMigrationFiles(tmpDir);
    assert.strictEqual(files.length, 2);

    const dry = await applyMigrations({ dryRun: true, migrationsDir: tmpDir });
    assert.strictEqual(dry.count, 2);
    assert.strictEqual(dry.executed[0].mode, 'dry-run');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('PASS: metrics-and-migrations.test.js');
}

runTests();
