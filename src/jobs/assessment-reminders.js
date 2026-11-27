'use strict';

const logger = require('../lib/logger');

async function runAssessmentReminders({ db = null } = {}) {
  if (!db || typeof db.query !== 'function') {
    logger.debug('assessment_reminders_skipped_no_db');
    return { reminded: 0 };
  }

  const res = await db.query(
    `SELECT COUNT(*)::int AS cnt FROM mentorship_milestones WHERE completed = false AND due_date < NOW()`
  ).catch(() => ({ rows: [{ cnt: 0 }] }));

  const overdue = (res.rows && res.rows[0] && res.rows[0].cnt) || 0;
  logger.info('assessment_reminders_checked', { overdueMilestones: overdue });
  return { overdueMilestones: overdue };
}

module.exports = { runAssessmentReminders };
