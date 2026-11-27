'use strict';

const assert = require('assert');
const { CustomDomainManager } = require('../../src/lib/custom-domains');
const { PayoutReconciliationEngine } = require('../../src/lib/payout-reconciliation');
const { E2EReadinessRunner } = require('../../src/lib/e2e-readiness-runner');

async function run() {
  // 1. Custom domain registration + TXT verification + host resolution
  const domMgr = new CustomDomainManager();
  const reg = domMgr.registerDomain({ institutionId: 'inst_601', hostname: 'learn.nairobi-tech.ac.ke' });
  assert.strictEqual(domMgr.resolveTenantByHost('learn.nairobi-tech.ac.ke'), null);

  const failedVer = domMgr.verifyDomain('learn.nairobi-tech.ac.ke', { dnsTxtRecords: ['wrong'] });
  assert.strictEqual(failedVer.verified, false);

  const okVer = domMgr.verifyDomain('learn.nairobi-tech.ac.ke', { dnsTxtRecords: [reg.verificationToken] });
  assert.strictEqual(okVer.verified, true);
  assert.strictEqual(domMgr.resolveTenantByHost('learn.nairobi-tech.ac.ke').institutionId, 'inst_601');

  // 2. Payout reconciliation with matched and discrepant entries
  const recon = new PayoutReconciliationEngine();
  const batch = recon.reconcileBatch({
    runBy: 'fin_admin',
    currency: 'KES',
    entries: [
      { payoutId: 'p1', expectedAmount: 10000, settledAmount: 10000 },
      { payoutId: 'p2', expectedAmount: 4000, settledAmount: 3850 }
    ]
  });
  assert.strictEqual(batch.matchedCount, 1);
  assert.strictEqual(batch.discrepancyCount, 1);
  assert.strictEqual(batch.varianceAmount, -150);
  assert.strictEqual(batch.status, 'variance_detected');

  // 3. E2E readiness suite
  const e2e = new E2EReadinessRunner();
  const report = await e2e.runSuite({ suiteName: 'smoke-test' });
  assert.strictEqual(report.status, 'passed');
  assert.strictEqual(report.failedChecks, 0);

  console.log('package6-domains-reconciliation-e2e.test.js passed');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
