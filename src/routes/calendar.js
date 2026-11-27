'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');

function escapeIcsText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsUtc(dateInput) {
  const d = new Date(dateInput || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return (
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

function buildIcsFeed(events = [], calendarName = 'ExpertHub Schedule') {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ExpertHub//Calendar Feed//EN',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`
  ];

  for (const ev of events) {
    const start = new Date(ev.startAt || Date.now());
    const end = new Date(ev.endAt || start.getTime() + 3600 * 1000);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${escapeIcsText(ev.id || `${start.getTime()}@experthub`)}`);
    lines.push(`DTSTAMP:${formatIcsUtc(new Date())}`);
    lines.push(`DTSTART:${formatIcsUtc(start)}`);
    lines.push(`DTEND:${formatIcsUtc(end)}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title || 'ExpertHub Session')}`);
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function createCalendarRouter({ db = null } = {}) {
  const router = express.Router();

  router.get('/feed.ics', requireAuth, async (req, res, next) => {
    try {
      let events = [];
      if (db && typeof db.query === 'function') {
        const r = await db.query(
          `SELECT id, title, scheduled_at AS start_at
           FROM consultations
           WHERE (user_id = $1 OR expert_id = $1) AND status != 'cancelled'
           ORDER BY scheduled_at ASC LIMIT 200`,
          [req.user.id]
        ).catch(() => ({ rows: [] }));
        events = (r.rows || []).map((row) => ({
          id: `consult-${row.id}`,
          title: row.title || 'Consultation Session',
          startAt: row.start_at
        }));
      }

      const ics = buildIcsFeed(events, 'ExpertHub Consultations');
      res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="experthub-schedule.ics"');
      return res.status(200).send(ics);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createCalendarRouter, buildIcsFeed };
