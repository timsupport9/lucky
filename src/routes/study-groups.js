'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createStudyGroupsRouter({ db = null } = {}) {
  const router = express.Router();
  const groups = new Map(); // groupId -> { id, title, topic, ownerId, maxMembers, members: Set, posts: [], createdAt }

  groups.set('sg-node-arch', {
    id: 'sg-node-arch',
    title: 'Backend Architecture & Systems Circle',
    topic: 'Node.js, PostgreSQL & Distributed Patterns',
    ownerId: 'usr-admin',
    maxMembers: 50,
    members: new Set(['usr-admin']),
    posts: [
      {
        id: 'pst-seed-1',
        authorId: 'usr-admin',
        body: 'Share your toughest idempotency or webhook deduplication edge case this week.',
        createdAt: '2026-11-01T09:00:00.000Z'
      }
    ],
    createdAt: '2026-11-01T08:00:00.000Z'
  });

  router.get('/', (_req, res) => {
    const items = Array.from(groups.values()).map((g) => ({
      id: g.id,
      title: g.title,
      topic: g.topic,
      ownerId: g.ownerId,
      maxMembers: g.maxMembers,
      memberCount: g.members.size,
      postCount: g.posts.length,
      createdAt: g.createdAt
    }));
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const title = String(req.body.title || '').trim();
      const topic = String(req.body.topic || 'General Study').trim();
      const maxMembers = Math.max(2, Math.min(500, Number(req.body.maxMembers || 30)));
      if (!title) {
        throw new ValidationError('Study group title is required');
      }

      const id = `sg_${crypto.randomBytes(5).toString('hex')}`;
      const record = {
        id,
        title,
        topic,
        ownerId: String(req.user.id),
        maxMembers,
        members: new Set([String(req.user.id)]),
        posts: [],
        createdAt: new Date().toISOString()
      };
      groups.set(id, record);

      await recordAudit({
        db,
        req,
        action: 'study_group.created',
        entityType: 'study_group',
        entityId: id,
        after: { id, title, topic, maxMembers }
      });

      return res.status(201).json({
        ok: true,
        group: {
          id: record.id,
          title: record.title,
          topic: record.topic,
          ownerId: record.ownerId,
          maxMembers: record.maxMembers,
          memberCount: record.members.size,
          createdAt: record.createdAt
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/join', requireAuth, (req, res, next) => {
    const g = groups.get(req.params.id);
    if (!g) return next(new NotFoundError('Study group not found'));
    const uid = String(req.user.id);
    if (!g.members.has(uid) && g.members.size >= g.maxMembers) {
      return next(new ValidationError('Study group has reached maximum member capacity'));
    }
    g.members.add(uid);
    return res.json({ ok: true, groupId: g.id, memberCount: g.members.size });
  });

  router.get('/:id/posts', (req, res, next) => {
    const g = groups.get(req.params.id);
    if (!g) return next(new NotFoundError('Study group not found'));
    return res.json({ ok: true, groupId: g.id, posts: g.posts });
  });

  router.post('/:id/posts', requireAuth, (req, res, next) => {
    const g = groups.get(req.params.id);
    if (!g) return next(new NotFoundError('Study group not found'));
    const body = String(req.body.body || '').trim();
    if (!body) return next(new ValidationError('Discussion post body is required'));

    const post = {
      id: `pst_${crypto.randomBytes(5).toString('hex')}`,
      authorId: String(req.user.id),
      body,
      createdAt: new Date().toISOString()
    };
    g.posts.push(post);
    return res.status(201).json({ ok: true, post });
  });

  return router;
}

module.exports = createStudyGroupsRouter;
