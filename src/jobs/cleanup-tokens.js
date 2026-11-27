'use strict';

const logger = require('../lib/logger');

async function runCleanupTokens({ db = null } = {}) {
  if (!db || typeof db.query !== 'function') {
    return { deleted: 0 };
  }

  const res = await db.query('DELETE FROM auth_tokens WHERE expires_at < NOW()').catch(() => ({ rowCount: 0 }));
  const deleted = res.rowCount || 0;
  logger.info('cleanup_tokens_complete', { deleted });
  return { deleted };
}

module.exports = { runCleanupTokens };
