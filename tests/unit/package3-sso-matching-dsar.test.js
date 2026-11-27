'use strict';

const assert = require('assert');
const { EnterpriseOnboardingManager } = require('../../src/lib/enterprise-onboarding');
const { MarketplaceMatchingEngine } = require('../../src/lib/marketplace-matching');
const { DsarPrivacyEngine } = require('../../src/lib/dsar-privacy-engine');

function run() {
  // 1. Institutional SSO + Bulk CSV import with error rows
  const ent = new EnterpriseOnboardingManager();
  ent.configureSso({
    institutionId: 'inst_ke_1',
    protocol: 'oidc',
    issuerUrl: 'https://sso.strathmore.edu',
    allowedDomains: ['strathmore.edu']
  });
  const ssoAuth = ent.authenticateSsoAssertion({
    institutionId: 'inst_ke_1',
    email: 'otieno@strathmore.edu',
    fullName: 'Otieno Odhiambo'
  });
  assert.strictEqual(ssoAuth.user.institution_id, 'inst_ke_1');
  assert.throws(
    () => ent.authenticateSsoAssertion({ institutionId: 'inst_ke_1', email: 'hacker@gmail.com' }),
    /not allowed/i
  );

  const job = ent.processBulkCsv({
    institutionId: 'inst_ke_1',
    actorId: 'adm_1',
    csvText: [
      'name,email,role,student_id',
      'Faith Njeri,faith@strathmore.edu,user,ST-01',
      'Bad Row,not-an-email,user,ST-02'
    ].join('\n')
  });
  assert.strictEqual(job.importedCount, 1);
  assert.strictEqual(job.failedCount, 1);

  // 2. Marketplace matching + saved search alerts
  const matcher = new MarketplaceMatchingEngine();
  matcher.saveSearchPreset({
    userId: 'usr_55',
    label: 'Fintech Advisors in KES',
    criteria: { skills: ['fintech'], maxBudget: 5000 }
  });
  matcher.upsertExpertProfile({
    expertId: 'exp_77',
    displayName: 'Mercy Wambui',
    skills: ['fintech', 'payments'],
    hourlyRate: 3500,
    ratingAvg: 4.9
  });
  const alerts = matcher.evaluateAlertsForExpert('exp_77');
  assert.strictEqual(alerts.length, 1);
  assert.strictEqual(alerts[0].userId, 'usr_55');

  // 3. DSAR export & erasure
  const dsar = new DsarPrivacyEngine();
  dsar.seedUserData('usr_55', {
    profile: { name: 'Mercy Learner', email: 'mercy@example.com' },
    messages: [{ id: 'm1', text: 'Hello' }]
  });
  const exported = dsar.exportUserData('usr_55');
  assert.strictEqual(exported.dataPackage.subject.profile.email, 'mercy@example.com');

  const erased = dsar.eraseAndAnonymizeUser('usr_55');
  assert.strictEqual(erased.status, 'completed');
  assert.strictEqual(dsar.userRecords.get('usr_55').anonymized, true);
  assert.strictEqual(dsar.userRecords.get('usr_55').messages.length, 0);

  console.log('package3-sso-matching-dsar.test.js passed');
}

run();
