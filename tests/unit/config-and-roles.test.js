'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { validateRuntimeConfig } = require('../../src/lib/config-validator');
const { inspectBackupArtifacts } = require('../../scripts/verify-backups');
const { roleCan, getRoleCapabilities } = require('../../src/lib/role-matrix');

function runTests() {
  // Config validation test
  const prodBad = validateRuntimeConfig({ NODE_ENV: 'production', PORT: '3000', JWT_SECRET: '' });
  assert.strictEqual(prodBad.ok, false);
  assert.ok(prodBad.errors.length >= 1);

  const devOk = validateRuntimeConfig({ NODE_ENV: 'development', PORT: '3000' });
  assert.strictEqual(devOk.ok, true);

  // Role matrix test
  assert.strictEqual(roleCan('admin', 'anything:at:all'), true);
  assert.strictEqual(roleCan('expert', 'request:payouts'), true);
  assert.strictEqual(roleCan('user', 'approve:payouts'), false);
  assert.ok(getRoleCapabilities('institution_admin').includes('manage:institution_branding'));

  // Backup inspector test
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eh-bak-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'snapshot-01.sql'), 'CREATE TABLE t(id int);');
    const res = inspectBackupArtifacts(tmpDir);
    assert.strictEqual(res.exists, true);
    assert.strictEqual(res.artifacts.length, 1);
    assert.strictEqual(res.artifacts[0].nonEmpty, true);
    assert.strictEqual(res.artifacts[0].sha256.length, 64);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('PASS: config-and-roles.test.js');
}

runTests();
