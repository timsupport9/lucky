'use strict';

const assert = require('assert');
const { WebhookQuarantineEngine } = require('../../src/lib/webhook-quarantine');
const { TenantRateQuotaManager } = require('../../src/lib/tenant-rate-quotas');
const { ReleaseManifestBuilder } = require('../../src/lib/release-manifest');

function run() {
  // 1. Webhook quarantine & replay/discard resolution
  const q = new WebhookQuarantineEngine();
  const item = q.quarantineEvent({
    provider: 'mpesa',
    eventId: 'mp_901',
    reason: 'invalid_signature',
    payload: { eventId: 'mp_901', amount: 1200 }
  });
  assert.strictEqual(item.status, 'quarantined');
  const resolved = q.resolveEntry(item.id, { action: 'replay', resolvedBy: 'ops_lead' });
  assert.strictEqual(resolved.status, 'replayed');

  // 2. Tenant rate quota consumption & limit enforcement
  const quotas = new TenantRateQuotaManager();
  quotas.setQuota({ tenantId: 'ten_701', tier: 'starter', requestsPerMinute: 2, dailyQuota: 5 });
  const r1 = quotas.consumeRequest('ten_701', 1);
  const r2 = quotas.consumeRequest('ten_701', 1);
  const r3 = quotas.consumeRequest('ten_701', 1);
  assert.strictEqual(r1.allowed, true);
  assert.strictEqual(r2.allowed, true);
  assert.strictEqual(r3.allowed, false);
  assert.strictEqual(r3.reason, 'rate_limit_exceeded');

  // 3. Release manifest checksum generation
  const rel = new ReleaseManifestBuilder();
  const manifest = rel.buildManifest({
    releaseTag: 'v2026.11.7',
    environment: 'production',
    wiringVersion: 'v13',
    latestMigration: '025'
  });
  assert.strictEqual(manifest.status, 'verified');
  assert.strictEqual(manifest.artifactChecksum.length, 64);

  console.log('package7-quarantine-quotas-manifests.test.js passed');
}

run();
