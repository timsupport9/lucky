'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { normalizePagination } = require('../lib/validators');

function createMessagesRouter({ io = null } = {}) {
  const router = express.Router();
  const threads = new Map(); // threadId -> { id, participants: [], messages: [] }

  function getOrCreateDirectThread(userA, userB) {
    const pair = [String(userA), String(userB)].sort();
    const id = `dm_${pair[0]}_${pair[1]}`;
    if (!threads.has(id)) {
      threads.set(id, {
        id,
        participants: pair,
        messages: [],
        createdAt: new Date().toISOString()
      });
    }
    return threads.get(id);
  }

  router.get('/threads', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const items = Array.from(threads.values())
      .filter((t) => t.participants.includes(uid))
      .map((t) => {
        const last = t.messages[t.messages.length - 1] || null;
        return {
          id: t.id,
          participants: t.participants,
          lastMessage: last,
          updatedAt: last ? last.createdAt : t.createdAt
        };
      });
    return res.json({ ok: true, items });
  });

  router.get('/threads/:threadId', requireAuth, (req, res, next) => {
    const thread = threads.get(req.params.threadId);
    if (!thread) return next(new NotFoundError('Conversation thread not found'));
    if (!thread.participants.includes(String(req.user.id)) && req.user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not a thread participant' } });
    }
    const { limit, offset } = normalizePagination(req.query, { page: 1, limit: 50, maxLimit: 100 });
    const slice = thread.messages.slice(offset, offset + limit);
    return res.json({ ok: true, threadId: thread.id, total: thread.messages.length, messages: slice });
  });

  router.post('/direct', requireAuth, (req, res, next) => {
    const recipientId = String(req.body.recipientId || '').trim();
    const body = String(req.body.body || '').trim();
    if (!recipientId || !body) {
      return next(new ValidationError('recipientId and body are required'));
    }

    const thread = getOrCreateDirectThread(req.user.id, recipientId);
    const msg = {
      id: `msg_${crypto.randomBytes(6).toString('hex')}`,
      senderId: String(req.user.id),
      recipientId,
      body,
      readAt: null,
      createdAt: new Date().toISOString()
    };
    thread.messages.push(msg);

    if (io && typeof io.to === 'function') {
      io.to(`user:${recipientId}`).emit('message:new', { threadId: thread.id, message: msg });
    }

    return res.status(201).json({ ok: true, threadId: thread.id, message: msg });
  });

  router.post('/threads/:threadId/read', requireAuth, (req, res, next) => {
    const thread = threads.get(req.params.threadId);
    if (!thread) return next(new NotFoundError('Conversation thread not found'));
    const uid = String(req.user.id);
    if (!thread.participants.includes(uid) && req.user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not a thread participant' } });
    }
    const now = new Date().toISOString();
    let marked = 0;
    for (const m of thread.messages) {
      if (m.senderId !== uid && !m.readAt) {
        m.readAt = now;
        marked += 1;
      }
    }
    return res.json({ ok: true, marked });
  });

  return router;
}

module.exports = createMessagesRouter;
