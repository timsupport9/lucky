'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createSupportRouter({ db = null } = {}) {
  const router = express.Router();
  const tickets = new Map();

  router.get('/tickets', requireAuth, (req, res) => {
    const isAdmin = req.user.role === 'admin' || req.user.role === 'staff';
    const uid = String(req.user.id);
    const items = Array.from(tickets.values()).filter((t) => isAdmin || String(t.userId) === uid);
    return res.json({ ok: true, items });
  });

  router.post('/tickets', requireAuth, async (req, res, next) => {
    try {
      const subject = String(req.body.subject || '').trim();
      const message = String(req.body.message || '').trim();
      const category = String(req.body.category || 'general').trim();
      const priority = ['low', 'normal', 'high', 'urgent'].includes(String(req.body.priority || '').toLowerCase())
        ? String(req.body.priority).toLowerCase()
        : 'normal';

      if (!subject || !message) {
        throw new ValidationError('subject and message are required');
      }

      const id = `tkt_${crypto.randomBytes(5).toString('hex')}`;
      const now = new Date().toISOString();
      const ticket = {
        id,
        userId: String(req.user.id),
        category,
        priority,
        subject,
        status: 'open',
        messages: [{ id: `tm_${Date.now()}`, authorId: String(req.user.id), body: message, createdAt: now }],
        createdAt: now,
        updatedAt: now
      };
      tickets.set(id, ticket);
      await recordAudit({ db, req, action: 'support.ticket_created', entityType: 'support_ticket', entityId: id });
      return res.status(201).json({ ok: true, ticket });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/tickets/:id/reply', requireAuth, (req, res, next) => {
    const ticket = tickets.get(req.params.id);
    if (!ticket) return next(new NotFoundError('Support ticket not found'));
    const isAdmin = req.user.role === 'admin' || req.user.role === 'staff';
    if (!isAdmin && String(ticket.userId) !== String(req.user.id)) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied to ticket' } });
    }
    const body = String(req.body.body || '').trim();
    if (!body) return next(new ValidationError('Reply body is required'));

    const reply = {
      id: `tm_${Date.now()}`,
      authorId: String(req.user.id),
      body,
      createdAt: new Date().toISOString()
    };
    ticket.messages.push(reply);
    ticket.updatedAt = reply.createdAt;
    if (isAdmin && ticket.status === 'open') {
      ticket.status = 'in_progress';
    }
    return res.status(201).json({ ok: true, reply, ticket });
  });

  router.patch('/tickets/:id/status', requireAuth, requireRole('admin', 'staff'), async (req, res, next) => {
    try {
      const ticket = tickets.get(req.params.id);
      if (!ticket) throw new NotFoundError('Support ticket not found');
      const allowed = ['open', 'in_progress', 'resolved', 'closed'];
      const nextStatus = String(req.body.status || '').trim();
      if (!allowed.includes(nextStatus)) {
        throw new ValidationError('Invalid ticket status');
      }
      const prev = ticket.status;
      ticket.status = nextStatus;
      ticket.updatedAt = new Date().toISOString();
      await recordAudit({
        db,
        req,
        action: 'support.ticket_status_changed',
        entityType: 'support_ticket',
        entityId: ticket.id,
        before: { status: prev },
        after: { status: nextStatus }
      });
      return res.json({ ok: true, ticket });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createSupportRouter;
