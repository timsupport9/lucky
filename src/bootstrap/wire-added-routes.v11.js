'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v11 — Master)
   Includes v10 routes + Package 5 Notification Digests,
   Institutional Scheduled Reports & Webhook Contract Verifier
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV11(app, { db = null, demoStore = null, io = null } = {}) {
  const v10 = tryRequire('./wire-added-routes.v10');
  const mounted = v10 && typeof v10.wireAllAddedRoutesV10 === 'function'
    ? v10.wireAllAddedRoutesV10(app, { db, demoStore, io })
    : [];

  const package5Mounts = [
    { path: '/api/notification-digests', mod: tryRequire('../routes/notification-digests'), passArgs: { db } },
    { path: '/api/institutional-reports', mod: tryRequire('../routes/institutional-scheduled-reports'), passArgs: { db } },
    { path: '/api/webhook-contracts', mod: tryRequire('../routes/webhook-contracts'), passArgs: { db } }
  ];

  for (const entry of package5Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV11 };
