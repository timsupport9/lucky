'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v8)
   Includes v7 routes + Package 2 Live Rooms/Whiteboard,
   Rich Assessments, and Verifiable Credentials
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutesV8(app, { db = null, demoStore = null, io = null } = {}) {
  const v7 = tryRequire('./wire-added-routes.v7');
  const mounted = v7 && typeof v7.wireAllAddedRoutesV7 === 'function'
    ? v7.wireAllAddedRoutesV7(app, { db, demoStore, io })
    : [];

  const package2Mounts = [
    { path: '/api/live-rooms', mod: tryRequire('../routes/live-rooms'), passArgs: { db, io } },
    { path: '/api/rich-assessments', mod: tryRequire('../routes/rich-assessments'), passArgs: { db } },
    { path: '/api/verifiable-credentials', mod: tryRequire('../routes/verifiable-credentials'), passArgs: { db } }
  ];

  for (const entry of package2Mounts) {
    if (typeof entry.mod === 'function') {
      app.use(entry.path, entry.mod(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutesV8 };
