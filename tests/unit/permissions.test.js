'use strict';

const assert = require('assert');
const {
  hasRole,
  hasCapability,
  isResourceOwner,
  canAccessConsultation,
  canManageInstitution
} = require('../../src/lib/permissions');

function runTests() {
  const learner = { id: 'u-1', role: 'user' };
  const expert = { id: 'e-2', role: 'expert' };
  const instAdmin = { id: 'i-3', role: 'institution_admin', institution_id: 'inst-10' };
  const admin = { id: 'a-1', role: 'admin' };

  assert.strictEqual(hasRole(learner, 'user'), true);
  assert.strictEqual(hasRole(learner, 'expert'), false);
  assert.strictEqual(hasRole(admin, 'anything'), true);

  assert.strictEqual(hasCapability(expert, 'course:publish_own'), true);
  assert.strictEqual(hasCapability(learner, 'course:publish_own'), false);

  assert.strictEqual(isResourceOwner(learner, { user_id: 'u-1' }), true);
  assert.strictEqual(isResourceOwner(learner, { user_id: 'u-999' }), false);

  assert.strictEqual(canAccessConsultation(expert, { user_id: 'u-1', expert_id: 'e-2' }), true);
  assert.strictEqual(canAccessConsultation(learner, { user_id: 'u-1', expert_id: 'e-2' }), true);
  assert.strictEqual(canAccessConsultation({ id: 'u-other', role: 'user' }, { user_id: 'u-1', expert_id: 'e-2' }), false);

  assert.strictEqual(canManageInstitution(instAdmin, 'inst-10'), true);
  assert.strictEqual(canManageInstitution(instAdmin, 'inst-99'), false);

  console.log('PASS: permissions.test.js');
}

runTests();
