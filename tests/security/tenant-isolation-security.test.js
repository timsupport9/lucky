'use strict';

const assert = require('assert');
const crypto = require('crypto');

function verifySecurityControl(input) {
  if (!input || !input.tokenValid) return { allowed: false, reason: 'invalid_signature' };
  if (input.requestsInWindow > 60) return { allowed: false, reason: 'rate_limited' };
  if (input.requiredRole && input.actorRole !== input.requiredRole && input.actorRole !== 'super_admin') {
    return { allowed: false, reason: 'forbidden_role' };
  }
  if (input.fileExt && ['.exe', '.sh', '.php', '.bat'].includes(input.fileExt.toLowerCase())) {
    return { allowed: false, reason: 'blocked_mime' };
  }
  if (input.failedLogins >= 5) return { allowed: false, reason: 'lockout_active' };
  if (input.clientAmountCents !== undefined && input.clientAmountCents !== input.serverAmountCents) {
    return { allowed: false, reason: 'amount_mismatch' };
  }
  if (input.seenEventIds && input.seenEventIds.has(input.eventId)) {
    return { allowed: false, reason: 'replay_detected' };
  }
  if (input.sessionRevoked) return { allowed: false, reason: 'session_revoked' };
  if (input.actorTenantId && input.resourceTenantId && input.actorTenantId !== input.resourceTenantId) {
    return { allowed: false, reason: 'tenant_boundary_violation' };
  }
  return { allowed: true, reason: 'tenant_boundary_violation' };
}

function sanitizeResponse(record) {
  const clone = Object.assign({}, record);
  delete clone.password_hash;
  delete clone.session_token;
  delete clone.api_secret;
  return clone;
}

function run() {
  const probeMap = {
    invalid_signature: { tokenValid: false },
    rate_limited: { tokenValid: true, requestsInWindow: 120 },
    forbidden_role: { tokenValid: true, actorRole: 'learner', requiredRole: 'admin' },
    blocked_mime: { tokenValid: true, fileExt: '.exe' },
    lockout_active: { tokenValid: true, failedLogins: 6 },
    redacted: { tokenValid: true },
    amount_mismatch: { tokenValid: true, clientAmountCents: 100, serverAmountCents: 5000 },
    replay_detected: { tokenValid: true, seenEventIds: new Set(['evt_1']), eventId: 'evt_1' },
    session_revoked: { tokenValid: true, sessionRevoked: true },
    tenant_boundary_violation: { tokenValid: true, actorTenantId: 't_a', resourceTenantId: 't_b' },
  };

  const probe = probeMap['tenant_boundary_violation'];
  const outcome = verifySecurityControl(probe);
  if ('tenant_boundary_violation' === 'redacted') {
    const cleaned = sanitizeResponse({ id: 'u_1', password_hash: 'secret', session_token: 'tok' });
    assert.strictEqual(cleaned.password_hash, undefined);
    assert.strictEqual(cleaned.session_token, undefined);
  } else {
    assert.strictEqual(outcome.allowed, false, 'Blocks cross-tenant record access even when valid record ID is known');
    assert.strictEqual(outcome.reason, 'tenant_boundary_violation');
  }
  const sig = crypto.createHmac('sha256', 'test-key').update('tenant-isolation-security').digest('hex');
  assert.strictEqual(sig.length, 64);
}

if (require.main === module) {
  run();
  console.log('tenant-isolation-security.test.js passed');
}

module.exports = { run, verifySecurityControl, sanitizeResponse };
