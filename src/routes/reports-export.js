'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function toCsv(rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escapeCell = (val) => {
    const s = String(val === null || val === undefined ? '' : val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(','))
  ];
  return lines.join('\r\n');
}

function createReportsExportRouter() {
  const router = express.Router();

  const datasets = {
    'cohort-summary': () => [
      { cohort: 'Cohort Alpha', trainees: 32, completion_pct: 78, avg_score_pct: 84 },
      { cohort: 'Cohort Beta', trainees: 24, completion_pct: 62, avg_score_pct: 75 }
    ],
    'payout-ledger': () => [
      { batch_id: 'po_001', currency: 'KES', gross: 10000, fee: 1000, net: 9000, status: 'disbursed' }
    ]
  };

  router.get('/:dataset', requireAuth, requireRole('admin', 'institution_admin', 'finance'), (req, res, next) => {
    const key = String(req.params.dataset || '').trim();
    const provider = datasets[key];
    if (!provider) {
      return next(new ValidationError(`Unsupported report dataset: ${key}`));
    }

    const format = String(req.query.format || 'json').toLowerCase();
    const rows = provider();

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${key}.csv"`);
      return res.status(200).send(toCsv(rows));
    }

    return res.json({ ok: true, dataset: key, count: rows.length, rows });
  });

  return router;
}

module.exports = { createReportsExportRouter, toCsv };
