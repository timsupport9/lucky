'use strict';

const logger = require('../lib/logger');
const mailer = require('../lib/mailer');

async function runSessionReminders({ db = null } = {}) {
  if (!db || typeof db.query !== 'function') {
    logger.debug('session_reminders_skipped_no_db');
    return { sent: 0 };
  }

  const upcoming = await db.query(
    `SELECT c.id, c.scheduled_at, u.email AS user_email, u.name AS user_name, e.name AS expert_name
     FROM consultations c
     JOIN users u ON u.id = c.user_id
     JOIN experts e ON e.id = c.expert_id
     WHERE c.status = 'confirmed'
       AND c.reminder_sent_at IS NULL
       AND c.scheduled_at BETWEEN NOW() AND NOW() + INTERVAL '24 hours'`
  ).catch(() => ({ rows: [] }));

  let sent = 0;
  for (const row of upcoming.rows || []) {
    await mailer.send({
      to: row.user_email,
      template: 'booking_confirmed',
      data: {
        userName: row.user_name,
        expertName: row.expert_name,
        scheduledAt: row.scheduled_at,
        roomUrl: `${process.env.APP_URL || ''}/#consultation-room/${row.id}`
      }
    });
    await db.query('UPDATE consultations SET reminder_sent_at = CURRENT_TIMESTAMP WHERE id = $1', [row.id]).catch(() => {});
    sent += 1;
  }

  logger.info('session_reminders_complete', { sent });
  return { sent };
}

module.exports = { runSessionReminders };
