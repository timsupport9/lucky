'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');
const { recordAudit } = require('../lib/audit');

function createPlatformConfigurationRouter({ db = null, service = null } = {}) {
  const router = express.Router();
  const records = new Map();

  function tenantOf(req) {
    return (req.user && (req.user.tenant_id || req.user.institution_id)) || req.headers['x-tenant-id'] || 'default';
  }

  router.get('/', requireAuth, async (req, res, next) => {
    try {
      const tenantId = tenantOf(req);
      const status = req.query.status ? String(req.query.status) : null;
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
      let items = Array.from(records.values()).filter((r) => r.tenantId === tenantId);
      if (status) items = items.filter((r) => r.status === status);
      return res.json({ ok: true, total: items.length, items: items.slice(0, limit) });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', requireAuth, async (req, res, next) => {
    try {
      const tenantId = tenantOf(req);
      const item = records.get(req.params.id);
      if (!item || item.tenantId !== tenantId) return next(new NotFoundError('PlatformConfiguration record not found'));
      return res.json({ ok: true, item });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', requireAuth, async (req, res, next) => {
    try {
      if (!req.body || req.body.configKey === undefined || req.body.configKey === '' || req.body.configValue === undefined || req.body.configValue === '') return next(new ValidationError('configKey, configValue are required'));
      const tenantId = tenantOf(req);
      const id = `plat_${crypto.randomBytes(6).toString('hex')}`;
      const now = new Date().toISOString();
      const entry = Object.assign({}, req.body, {
        id,
        tenantId,
        createdBy: String(req.user.id),
        status: req.body.status || 'active',
        createdAt: now,
        updatedAt: now
      });
      if (service && typeof service.create === 'function') {
        const created = await service.create(entry, req.user);
        records.set(created.id || id, created);
        return res.status(201).json({ ok: true, item: created });
      }
      records.set(id, entry);
      await recordAudit({ db, req, action: 'platform_configurations.created', entityType: 'platform_configurations', entityId: id, after: entry });
      return res.status(201).json({ ok: true, item: entry });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id', requireAuth, async (req, res, next) => {
    try {
      const tenantId = tenantOf(req);
      const existing = records.get(req.params.id);
      if (!existing || existing.tenantId !== tenantId) return next(new NotFoundError('PlatformConfiguration record not found'));
      const before = Object.assign({}, existing);
      const updated = Object.assign(existing, req.body || {}, {
        id: existing.id,
        tenantId: existing.tenantId,
        updatedAt: new Date().toISOString()
      });
      records.set(updated.id, updated);
      await recordAudit({ db, req, action: 'platform_configurations.updated', entityType: 'platform_configurations', entityId: updated.id, before, after: updated });
      return res.json({ ok: true, item: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', requireAuth, requireRole(['admin', 'super_admin', 'institution_admin']), async (req, res, next) => {
    try {
      const tenantId = tenantOf(req);
      const existing = records.get(req.params.id);
      if (!existing || existing.tenantId !== tenantId) return next(new NotFoundError('PlatformConfiguration record not found'));
      records.delete(req.params.id);
      await recordAudit({ db, req, action: 'platform_configurations.deleted', entityType: 'platform_configurations', entityId: req.params.id, before: existing });
      return res.json({ ok: true, deletedId: req.params.id });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createPlatformConfigurationRouter;
