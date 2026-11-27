'use strict';

const assert = require('assert');
const { signStatelessToken, verifyStatelessToken, generateCertificateSerial } = require('../../src/lib/tokens');
const cache = require('../../src/lib/cache');

async function runTests() {
  const tok = signStatelessToken({ sub: 'user-42', role: 'user' }, 60);
  const res = verifyStatelessToken(tok);
  assert.strictEqual(res.valid, true);
  assert.strictEqual(res.payload.sub, 'user-42');

  const bad = verifyStatelessToken(tok + 'tamper');
  assert.strictEqual(bad.valid, false);

  const serial = generateCertificateSerial('course-1', 'user-42');
  assert.ok(/^EH-[A-Z0-9]+-[A-Z0-9]{8}$/.test(serial));

  cache.clear();
  cache.set('k1', 'v1', { ttlSeconds: 30, tags: ['t1'] });
  assert.strictEqual(cache.get('k1'), 'v1');
  cache.invalidateTag('t1');
  assert.strictEqual(cache.get('k1'), undefined);

  console.log('PASS: tokens-and-cache.test.js');
}

runTests();
