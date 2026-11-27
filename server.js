/* ============================================================
   ExpertHub 2.0 — thin bootstrap (Harmonised with Batches 5–8 & Ported Routes)
   Wires: config -> context -> demo store -> express app -> routes -> sockets -> jobs
   ============================================================ */
'use strict';

require('dotenv').config();

const http = require('http');
const express = require('express');

const config = require('./src/config');
const ctx = require('./src/context');
const paths = require('./src/paths');

/* Prime shared context before any module reads it */
ctx.config = config;
if (paths && !ctx.paths) {
  ctx.paths = paths;
}

const { seedDemoMemory } = require('./src/lib/demo-store');
const { buildApp, staticAndSpa, errorHandler } = require('./src/lib/middleware');
const { attachSocket } = require('./src/lib/socket');
const { mountDemoRouter } = require('./src/demo/router');
const { mountRoutes } = require('./src/routes');
const { tryConnect, shutdownPool, getPool } = require('./src/lib/db');
const { verifyStatelessToken } = require('./src/lib/tokens');
const sessionStore = require('./src/lib/session-store');

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err && err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function resolveFactoryOrRouter(mod) {
  if (!mod) return null;
  if (typeof mod === 'function') return mod;
  if (typeof mod === 'object') {
    if (typeof mod.default === 'function') return mod.default;
    const factoryKey = Object.keys(mod).find(
      (k) => /^create[A-Z].*Router$/.test(k) && typeof mod[k] === 'function'
    );
    if (factoryKey) return mod[factoryKey];
  }
  return mod;
}

const calendarRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/calendar'));
const certificatesRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/certificates'));
const announcementsRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/announcements'));
const assessmentsRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/assessments'));
const mentorshipRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/mentorship'));
const sessionsRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/sessions'));
const privacyRouterModule = resolveFactoryOrRouter(tryRequire('./src/routes/privacy'));
const portedRoutesModule = resolveFactoryOrRouter(
  tryRequire('./src/routes/register-ported-monorepo-routes')
);

const { runPayoutReconcile } = tryRequire('./src/jobs/payout-reconcile') || {};
const { runAssessmentReminders } = tryRequire('./src/jobs/assessment-reminders') || {};

function resolveDb() {
  if (typeof getPool === 'function') {
    try {
      return getPool();
    } catch (_) {
      return null;
    }
  }
  return ctx.db || null;
}

function isExpressRouter(candidate) {
  return Boolean(candidate && typeof candidate === 'function' && typeof candidate.use === 'function');
}

function attachRouterIfPresent(app, mountPath, factoryOrRouter, deps) {
  const target = resolveFactoryOrRouter(factoryOrRouter);
  if (!target) return;

  if (isExpressRouter(target)) {
    app.use(mountPath, target);
    return;
  }

  if (typeof target === 'function') {
    const resolved = target(deps);
    if (resolved) {
      app.use(mountPath, resolved);
    }
    return;
  }

  app.use(mountPath, target);
}

(async () => {
  /* 1. Demo store is always primed — it becomes the live store if DB is down */
  await seedDemoMemory();

  /* 2. Build express app */
  const app = express();
  buildApp(app);

  /* Hydrate req.user & req.sessionId from Bearer token when present */
  app.use((req, _res, next) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verified = verifyStatelessToken(token);
      if (verified && verified.valid && verified.payload) {
        req.user = {
          id: verified.payload.sub,
          role: verified.payload.role || 'user',
          name: verified.payload.name || null,
          email: verified.payload.email || null,
          institution_id: verified.payload.institution_id || null
        };
        if (verified.payload.sid) {
          const activeSess = sessionStore.getActiveSession(verified.payload.sid);
          if (activeSess) {
            req.sessionId = activeSess.id;
          }
        }
      }
    }
    next();
  });

  /* 3. Demo router FIRST — only intercepts when ctx.demo.active */
  mountDemoRouter(app);

  /* 4. Real routes — guarded by requireDB, so they no-op in demo mode */
  mountRoutes(app);

  /* Mount Batch 5–7 & harmonised API routes */
  const dbRef = resolveDb();
  const routeDeps = { db: dbRef, getDb: resolveDb, ctx, config };

  attachRouterIfPresent(app, '/api/calendar', calendarRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api', certificatesRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api/announcements', announcementsRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api/assessments', assessmentsRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api/mentorship', mentorshipRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api/sessions', sessionsRouterModule, routeDeps);
  attachRouterIfPresent(app, '/api/privacy', privacyRouterModule, routeDeps);

  if (typeof portedRoutesModule === 'function') {
    await portedRoutesModule(app, routeDeps);
  } else if (
    portedRoutesModule &&
    typeof portedRoutesModule.registerPortedMonorepoRoutes === 'function'
  ) {
    await portedRoutesModule.registerPortedMonorepoRoutes(app, routeDeps);
  }

  /* 5. Static assets + SPA fallback (dynamic landing page served from index.html) */
  staticAndSpa(app);

  /* 6. Error handler last */
  errorHandler(app);

  /* 7. HTTP + Socket.io */
  const server = http.createServer(app);
  ctx.io = attachSocket(server);

  server.listen(config.port, () => {
    console.log(`\n  ExpertHub 2.0 API -> http://localhost:${config.port}`);
    console.log(`   Environment: ${config.env}`);
    console.log(`   Health:      http://localhost:${config.port}/api/health`);
    console.log(`   Landing:     http://localhost:${config.port}/api/public/landing`);
    if (ctx.demo.active) {
      console.log('\n   DEMO MODE ACTIVE — in-memory backend');
      console.log('      admin@platform.com   / admin123');
      console.log('      expert@platform.com  / expert123');
      console.log('      learner@platform.com / learner123');
      console.log('      ops@acme.com         / ops123');
      console.log('      coord@acme.com       / coord123');
    } else {
      console.log(`   DB target: ${config.db.host}:${config.db.port}/${config.db.database}`);
    }
    console.log('');
    if (!ctx.demo.forced && config.db.enabled) tryConnect();
  });

  /* Hourly background reconciliation & reminder checks */
  const jobTimer = setInterval(async () => {
    try {
      const currentDb = resolveDb();
      if (typeof runPayoutReconcile === 'function') {
        await runPayoutReconcile({ db: currentDb, ctx, config });
      }
      if (typeof runAssessmentReminders === 'function') {
        await runAssessmentReminders({ db: currentDb, ctx, config });
      }
    } catch (err) {
      console.error('[scheduledJobError]', err);
    }
  }, 60 * 60 * 1000);

  if (typeof jobTimer.unref === 'function') {
    jobTimer.unref();
  }

  async function shutdown(signal) {
    console.log(`\n[${signal}] shutting down…`);
    clearInterval(jobTimer);
    try { await shutdownPool(); } catch {}
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  }
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
  process.on('uncaughtException', (err) => console.error('[uncaughtException]', err));
})();
