'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v10 — Complete)
   Includes v9 routes + Package 4 Observability/Backup Drills,
   Referral Attribution & Course Drip/Prerequisites
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV10(app, { db = null, demoStore = null, io = null } = {}) {
  const v9 = tryRequire('./wire-added-routes.v9');
  const mounted = v9 && typeof v9.wireAllAddedRoutesV9 === 'function'
    ? v9.wireAllAddedRoutesV9(app, { db, demoStore, io })
    : [];

  const package4Mounts = [
    { path: '/api/observability-ops', mod: tryRequire('../routes/observability-ops'), passArgs: { db } },
    { path: '/api/referral-attribution', mod: tryRequire('../routes/referral-attribution'), passArgs: { db } },
    { path: '/api/course-drip', mod: tryRequire('../routes/course-drip'), passArgs: { db } }
  ];

  for (const entry of package4Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV10 };
