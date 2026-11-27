'use strict';

const express = require('express');
const { requireAuth, hasRole } = require('../lib/permissions');
const { ForbiddenError, ValidationError } = require('../lib/errors');

function toCsv(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v) => `"${String(v === null || v === undefined ? '' : v).replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => esc(row[h])).join(','));
  }
  return lines.join('\n');
}

function createExportRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/:dataset', requireAuth, async (req, res, next) => {
    try {
      const dataset = String(req.params.dataset || '').toLowerCase();
      const format = String(req.query.format || 'csv').toLowerCase();
      if (!['csv', 'json'].includes(format)) {
        throw new ValidationError('Format must be csv or json');
      }

      let rows = [];
      if (dataset === 'wallet-transactions') {
        if (db && typeof db.query === 'function') {
          const r = await db.query(
            'SELECT id, type, amount, currency, status, reference, created_at FROM wallet_transactions WHERE user_id = $1 ORDER BY created_at DESC',
            [req.user.id]
          );
          rows = r.rows || [];
        }
      } else if (dataset === 'audit-logs') {
        if (!hasRole(req.user, ['admin', 'super_admin'])) {
          throw new ForbiddenError('Admin privileges required for audit log export');
        }
        if (db && typeof db.query === 'function') {
          const r = await db.query('SELECT id, actor_id, action, entity_type, entity_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 5000');
          rows = r.rows || [];
        }
      } else {
        throw new ValidationError(`Unknown export dataset: ${dataset}`);
      }

      if (format === 'json') {
        return res.json({ ok: true, dataset, count: rows.length, rows });
      }

      const csv = toCsv(rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="experthub-${dataset}-${Date.now()}.csv"`);
      return res.status(200).send(csv);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createExportRouter;
