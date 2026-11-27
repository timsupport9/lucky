'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createModerationRouter({ db = null } = {}) {
  const router = express.Router();
  const flags = new Map();

  router.get('/flags', requireAuth, requireRole('admin', 'staff'), (req, res) => {
    const statusFilter = req.query.status ? String(req.query.status).trim() : null;
    const items = Array.from(flags.values()).filter((f) => !statusFilter || f.status === statusFilter);
    return res.json({ ok: true, items });
  });

  router.post('/flags', requireAuth, (req, res, next) => {
    const targetType = String(req.body.targetType || '').trim();
    const targetId = String(req.body.targetId || '').trim();
    const reason = String(req.body.reason || '').trim();
    if (!targetType || !targetId || !reason) {
      return next(new ValidationError('targetType, targetId, and reason are required'));
    }

    const id = `flg_${crypto.randomBytes(5).toString('hex')}`;
    const record = {
      id,
      reporterId: String(req.user.id),
      targetType,
      targetId,
      reason,
      status: 'pending',
      resolutionNote: null,
      createdAt: new Date().toISOString()
    };
    flags.set(id, record);
    return res.status(201).json({ ok: true, flag: record });
  });

  router.post('/flags/:id/resolve', requireAuth, requireRole('admin', 'staff'), async (req, res, next) => {
    try {
      const record = flags.get(req.params.id);
      if (!record) throw new NotFoundError('Moderation flag not found');
      const decision = String(req.body.decision || 'resolved').trim();
      const note = String(req.body.note || '').trim();

      const prev = record.status;
      record.status = ['dismissed', 'action_taken', 'resolved'].includes(decision) ? decision : 'resolved';
      record.resolutionNote = note || null;
      record.resolvedBy = String(req.user.id);
      record.resolvedAt = new Date().toISOString();

      await recordAudit({
        db,
        req,
        action: 'moderation.flag_resolved',
        entityType: 'moderation_flag',
        entityId: record.id,
        before: { status: prev },
        after: { status: record.status, note: record.resolutionNote }
      });

      return res.json({ ok: true, flag: record });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createModerationRouter;
