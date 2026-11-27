'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v9 — Final)
   Includes v8 routes (v1–v7 + Live Rooms, Rich Assessments,
   Verifiable Credentials) + Package 3 Enterprise SSO/Bulk
   Onboarding, Marketplace Matching/Alerts & DSAR Privacy
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV9(app, { db = null, demoStore = null, io = null } = {}) {
  const v8 = tryRequire('./wire-added-routes.v8');
  const mounted = v8 && typeof v8.wireAllAddedRoutesV8 === 'function'
    ? v8.wireAllAddedRoutesV8(app, { db, demoStore, io })
    : [];

  const package3Mounts = [
    { path: '/api/enterprise-onboarding', mod: tryRequire('../routes/enterprise-onboarding'), passArgs: { db } },
    { path: '/api/marketplace-matching', mod: tryRequire('../routes/marketplace-matching'), passArgs: { db } },
    { path: '/api/dsar-privacy', mod: tryRequire('../routes/dsar-privacy'), passArgs: { db } }
  ];

  for (const entry of package3Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV9 };
