'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v12 — Complete)
   Includes v11 routes + Package 6 Custom Domains,
   Payout Reconciliation & E2E Readiness Runner
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV12(app, { db = null, demoStore = null, io = null } = {}) {
  const v11 = tryRequire('./wire-added-routes.v11');
  const mounted = v11 && typeof v11.wireAllAddedRoutesV11 === 'function'
    ? v11.wireAllAddedRoutesV11(app, { db, demoStore, io })
    : [];

  const package6Mounts = [
    { path: '/api/custom-domains', mod: tryRequire('../routes/custom-domains'), passArgs: { db } },
    { path: '/api/payout-reconciliation', mod: tryRequire('../routes/payout-reconciliation'), passArgs: { db } },
    { path: '/api/e2e-readiness', mod: tryRequire('../routes/e2e-readiness'), passArgs: { db } }
  ];

  for (const entry of package6Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV12 };
