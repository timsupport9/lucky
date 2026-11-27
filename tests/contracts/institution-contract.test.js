'use strict';

const assert = require('assert');

const REQUIRED_REQUEST_FIELDS = ["institutionId", "name", "tenantSlug"];
const EXPECTED_RESPONSE_KEYS = ["id", "name", "status"];

function validateRequest(payload) {
  const missing = REQUIRED_REQUEST_FIELDS.filter((k) => payload == null || payload[k] === undefined || payload[k] === '');
  return { ok: missing.length === 0, status: missing.length === 0 ? 200 : 400, missing };
}

function validateResponse(res) {
  const missing = EXPECTED_RESPONSE_KEYS.filter((k) => res == null || res[k] === undefined);
  return { ok: missing.length === 0, missing };
}

function run() {
  const validPayload = Object.fromEntries(REQUIRED_REQUEST_FIELDS.map((k) => [k, 'sample_value']));
  assert.strictEqual(validateRequest(validPayload).ok, true);
  assert.strictEqual(validateRequest({}).status, 400);
  assert.strictEqual(validateResponse({"id": "inst_1", "name": "Academy", "status": "active"}).ok, true);
}

if (require.main === module) {
  run();
  console.log('institution-contract.test.js passed');
}

module.exports = { run, validateRequest, validateResponse, REQUIRED_REQUEST_FIELDS, EXPECTED_RESPONSE_KEYS };
