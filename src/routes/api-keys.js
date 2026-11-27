'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createApiKeysRouter({ db = null } = {}) {
  const router = express.Router();
  const keys = new Map(); // id -> keyRecord

  function hashSecret(rawSecret) {
    return crypto.createHash('sha256').update(String(rawSecret)).digest('hex');
  }

  router.get('/', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const items = Array.from(keys.values())
      .filter((k) => k.ownerId === uid)
      .map((k) => ({
        id: k.id,
        name: k.name,
        prefix: k.prefix,
        scopes: k.scopes,
        revoked: k.revoked,
        createdAt: k.createdAt,
        lastUsedAt: k.lastUsedAt
      }));
    return res.json({ ok: true, items });
  });

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      const name = String(req.body.name || '').trim();
      const scopes = Array.isArray(req.body.scopes) && req.body.scopes.length > 0
        ? req.body.scopes.map((s) => String(s).trim()).filter(Boolean)
        : ['read:profile'];

      if (!name) {
        throw new ValidationError('API key name is required');
      }

      const id = `key_${crypto.randomBytes(5).toString('hex')}`;
      const rawSecret = `eh_live_${crypto.randomBytes(24).toString('hex')}`;
      const prefix = rawSecret.slice(0, 14);
      const record = {
        id,
        ownerId: String(req.user.id),
        name,
        prefix,
        secretHash: hashSecret(rawSecret),
        scopes,
        revoked: false,
        createdAt: new Date().toISOString(),
        lastUsedAt: null
      };
      keys.set(id, record);

      await recordAudit({
        db,
        req,
        action: 'api_key.created',
        entityType: 'api_key',
        entityId: id,
        after: { id, name, prefix, scopes }
      });

      return res.status(201).json({
        ok: true,
        key: {
          id: record.id,
          name: record.name,
          prefix: record.prefix,
          scopes: record.scopes,
          secret: rawSecret,
          createdAt: record.createdAt
        }
      });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', requireAuth, async (req, res, next) => {
    try {
      const record = keys.get(req.params.id);
      if (!record || record.ownerId !== String(req.user.id)) {
        throw new NotFoundError('API key not found');
      }
      record.revoked = true;
      record.revokedAt = new Date().toISOString();

      await recordAudit({
        db,
        req,
        action: 'api_key.revoked',
        entityType: 'api_key',
        entityId: record.id,
        after: { revoked: true }
      });

      return res.json({ ok: true, id: record.id, revoked: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createApiKeysRouter;
