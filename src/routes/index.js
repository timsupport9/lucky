'use strict';

const requireDBSwitch = require('./_requireDB');
const ctx = require('../context');
const config = require('../config');
const { getPool } = require('../lib/db');

const publicRoutes = require('./public');
const authRoutes = require('./auth');
const commonRoutes = require('./common');
const eschoolRoutes = require('./eschool');
const userRoutes = require('./user');
const expertsRoutes = require('./experts');
const consultationsRoutes = require('./consultations');
const expertPanelRoutes = require('./expert-panel');
const adminRoutes = require('./admin');
const adminInstitutionsRoutes = require('./admin-institutions');
const institutionRoutes = require('./institution/index');
const workspaceRoutes = require('./workspace');

function tryRequire(modPath) {
  try { return require(modPath); } catch (err) {
    if (err && err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

const standaloneFactories = {
  calendar: tryRequire('./calendar'),
  certificates: tryRequire('./certificates'),
  announcements: tryRequire('./announcements'),
  assessments: tryRequire('./assessments'),
  mentorship: tryRequire('./mentorship'),
  sessions: tryRequire('./sessions'),
  privacy: tryRequire('./privacy'),
};

function healthHandler(_req, res) {
  res.json({
    ok: true,
    env: config.env,
    uptime: process.uptime(),
    demo_mode: ctx.demo.active,
    db: {
      configured: config.db.enabled,
      connected: ctx.dbState.connected,
      last_attempt: ctx.dbState.lastAttempt,
      last_success: ctx.dbState.lastSuccess,
      last_error: ctx.dbState.lastError,
    },
  });
}

function mountRoutes(app, extraDeps = {}) {
  const resolveDb = () => extraDeps.db || ctx.db || (ctx.dbState && ctx.dbState.pool) || getPool();

  app.use('/api', publicRoutes);
  app.use('/api/auth', requireDBSwitch, authRoutes);
  app.use('/api/common', requireDBSwitch, commonRoutes);
  app.use('/api/eschool', requireDBSwitch, eschoolRoutes);
  app.use('/api/user', requireDBSwitch, userRoutes);
  app.use('/api/experts', requireDBSwitch, expertsRoutes);
  app.use('/api/consultations', requireDBSwitch, consultationsRoutes);
  app.use('/api/expert', requireDBSwitch, expertPanelRoutes);
  app.use('/api/admin/institutions', requireDBSwitch, adminInstitutionsRoutes);
  app.use('/api/admin', requireDBSwitch, adminRoutes);
  app.use('/api/institution', requireDBSwitch, institutionRoutes);
  app.use('/api/workspace', requireDBSwitch, workspaceRoutes);

  // Mount standalone routers once with shared deps
  for (const [name, factory] of Object.entries(standaloneFactories)) {
    if (typeof factory === 'function') {
      app.use(`/api/${name}`, requireDBSwitch, factory({ getDb: resolveDb, ctx, config }));
    }
  }

  // Single master mount for all 53 /api/v1/* addition modules
  const additionsMod = tryRequire('./register-all-additions');
  if (additionsMod && typeof additionsMod.registerAllExpertHubAdditions === 'function') {
    additionsMod.registerAllExpertHubAdditions(app, { db: resolveDb(), ctx, config });
  }

  app.use('/api/', (req, res) => {
    res.status(404).json({
      error: 'Endpoint not found',
      path: req.path,
      method: req.method,
      demo_mode: ctx.demo.active,
    });
  });
}

module.exports = { mountRoutes, healthHandler };
