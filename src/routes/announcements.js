'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');

const activeAnnouncements = [
  {
    id: 'ann-welcome-2026',
    title: 'Welcome to ExpertHub — Consultations, Courses & Institutions',
    body: 'Explore verified domain experts, structured learning tracks, and institutional cohorts.',
    audience: 'all',
    active: true
  }
];

const dismissedByUser = new Map();

function createAnnouncementsRouter() {
  const router = express.Router();

  router.get('/active', (req, res) => {
    const role = (req.user && req.user.role) || String(req.query.role || 'all').toLowerCase();
    const userId = req.user ? String(req.user.id) : null;
    const dismissed = userId && dismissedByUser.get(userId) ? dismissedByUser.get(userId) : new Set();

    const items = activeAnnouncements.filter(
      (a) => a.active !== false && (a.audience === 'all' || a.audience === role) && !dismissed.has(a.id)
    );

    return res.json({ ok: true, items });
  });

  router.post('/:id/dismiss', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    if (!dismissedByUser.has(uid)) dismissedByUser.set(uid, new Set());
    dismissedByUser.get(uid).add(req.params.id);
    return res.json({ ok: true, id: req.params.id });
  });

  return router;
}

module.exports = createAnnouncementsRouter;
