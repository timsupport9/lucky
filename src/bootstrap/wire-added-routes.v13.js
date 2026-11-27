'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v13 — Complete)
   Includes v12 routes + Package 7 Webhook Quarantine,
   Tenant Rate Quotas & Deployment Release Manifests
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV13(app, { db = null, demoStore = null, io = null } = {}) {
  const v12 = tryRequire('./wire-added-routes.v12');
  const mounted = v12 && typeof v12.wireAllAddedRoutesV12 === 'function'
    ? v12.wireAllAddedRoutesV12(app, { db, demoStore, io })
    : [];

  const package7Mounts = [
    { path: '/api/webhook-quarantine', mod: tryRequire('../routes/webhook-quarantine'), passArgs: { db } },
    { path: '/api/tenant-rate-quotas', mod: tryRequire('../routes/tenant-rate-quotas'), passArgs: { db } },
    { path: '/api/release-manifests', mod: tryRequire('../routes/release-manifests'), passArgs: { db } }
  ];

  for (const entry of package7Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV13 };
