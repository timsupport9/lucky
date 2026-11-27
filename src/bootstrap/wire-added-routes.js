'use strict';

/* ============================================================
   ExpertHub Consolidated Route Wiring Bundle (v6)
   Mounts all added route factories across Batches 5–7 & Phases 7–65
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function wireAllAddedRoutes(app, { db = null, demoStore = null, io = null } = {}) {
  const routeMounts = [
    { path: '/api/calendar', mod: tryRequire('../routes/calendar'), passArgs: { db } },
    { path: '/api', mod: tryRequire('../routes/certificates'), passArgs: { db } },
    { path: '/api/announcements', mod: tryRequire('../routes/announcements'), passArgs: { db } },
    { path: '/api/assessments', mod: tryRequire('../routes/assessments'), passArgs: { db } },
    { path: '/api/mentorship', mod: tryRequire('../routes/mentorship'), passArgs: { db } },
    { path: '/api/sessions', mod: tryRequire('../routes/sessions'), passArgs: { db } },
    { path: '/api/privacy', mod: tryRequire('../routes/privacy'), passArgs: { db } },
    { path: '/api/messages', mod: tryRequire('../routes/messages'), passArgs: { db, io } },
    { path: '/api/support', mod: tryRequire('../routes/support'), passArgs: { db } },
    { path: '/api/referrals', mod: tryRequire('../routes/referrals'), passArgs: { db } },
    { path: '/api/progress', mod: tryRequire('../routes/progress'), passArgs: { db } },
    { path: '/api/moderation', mod: tryRequire('../routes/moderation'), passArgs: { db } },
    { path: '/api/webhooks-extended', mod: tryRequire('../routes/webhooks-extended'), passArgs: { db } },
    { path: '/api/payouts', mod: tryRequire('../routes/payouts'), passArgs: { db } },
    { path: '/api/analytics', mod: tryRequire('../routes/analytics'), passArgs: { db, demoStore } },
    { path: '/api/reports-export', mod: tryRequire('../routes/reports-export'), passArgs: { db } },
    { path: '/api/tenant-branding', mod: tryRequire('../routes/tenant-branding'), passArgs: { db } },
    { path: '/api/api-keys', mod: tryRequire('../routes/api-keys'), passArgs: { db } },
    { path: '/api/portfolio', mod: tryRequire('../routes/portfolio'), passArgs: { db } },
    { path: '/api/events-rsvp', mod: tryRequire('../routes/events-rsvp'), passArgs: { db } },
    { path: '/api/availability', mod: tryRequire('../routes/availability'), passArgs: { db } },
    { path: '/api/diagnostics', mod: tryRequire('../routes/diagnostics'), passArgs: { db } },
    { path: '/api/learning-paths', mod: tryRequire('../routes/learning-paths'), passArgs: { db } },
    { path: '/api/invoices', mod: tryRequire('../routes/invoices'), passArgs: { db } },
    { path: '/api/subscriptions', mod: tryRequire('../routes/subscriptions'), passArgs: { db } },
    { path: '/api/metrics', mod: tryRequire('../routes/metrics'), passArgs: { db } },
    { path: '/api/study-groups', mod: tryRequire('../routes/study-groups'), passArgs: { db } },
    { path: '/api/session-recaps', mod: tryRequire('../routes/session-recaps'), passArgs: { db } },
    { path: '/api/endorsements', mod: tryRequire('../routes/endorsements'), passArgs: { db } },
    { path: '/api/course-qa', mod: tryRequire('../routes/course-qa'), passArgs: { db } },
    { path: '/api/office-hours', mod: tryRequire('../routes/office-hours'), passArgs: { db } },
    { path: '/api/consent', mod: tryRequire('../routes/consent'), passArgs: { db } },
    { path: '/api/assignments', mod: tryRequire('../routes/assignments'), passArgs: { db } },
    { path: '/api/surveys', mod: tryRequire('../routes/surveys'), passArgs: { db } },
    { path: '/api/bookmarks', mod: tryRequire('../routes/bookmarks'), passArgs: { db } },
    { path: '/api/feature-flags', mod: tryRequire('../routes/feature-flags'), passArgs: { db } },
    { path: '/api/system-status', mod: tryRequire('../routes/system-status'), passArgs: { db } },
    { path: '/api/preferences', mod: tryRequire('../routes/preferences'), passArgs: { db } },
    { path: '/api/catalog-search', mod: tryRequire('../routes/catalog-search'), passArgs: { db } },
    { path: '/api/webhook-subscriptions', mod: tryRequire('../routes/webhooks-subscriptions'), passArgs: { db } },
    { path: '/api/audit-stream', mod: tryRequire('../routes/audit-stream'), passArgs: { db } },
    { path: '/api/cert-engine', mod: tryRequire('../routes/certificates-engine'), passArgs: { db } },
    { path: '/api/disputes', mod: tryRequire('../routes/disputes'), passArgs: { db } },
    { path: '/api/mentorship-sessions', mod: tryRequire('../routes/mentorship-sessions'), passArgs: { db } },
    { path: '/api/streaks', mod: tryRequire('../routes/streaks'), passArgs: { db } },
    { path: '/api/saved-searches', mod: tryRequire('../routes/saved-searches'), passArgs: { db } },
    { path: '/api/course-reviews', mod: tryRequire('../routes/course-reviews'), passArgs: { db } },
    { path: '/api/recordings', mod: tryRequire('../routes/recordings'), passArgs: { db } },
    { path: '/api/cohort-alerts', mod: tryRequire('../routes/cohort-alerts'), passArgs: { db } }
  ];

  const mounted = [];
  for (const entry of routeMounts) {
    const factory =
      typeof entry.mod === 'function'
        ? entry.mod
        : entry.mod && typeof entry.mod.createExtendedWebhooksRouter === 'function'
          ? entry.mod.createExtendedWebhooksRouter
          : null;

    if (typeof factory === 'function') {
      app.use(entry.path, factory(entry.passArgs));
      mounted.push(entry.path);
    }
  }

  return mounted;
}

module.exports = { wireAllAddedRoutes };
