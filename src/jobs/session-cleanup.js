'use strict';

const logger = require('../lib/logger');

async function runSessionCleanup({ db = null, sessionStore = null } = {}) {
  let prunedMemory = 0;
  if (sessionStore && sessionStore.sessions instanceof Map) {
    const now = Date.now();
    for (const [sid, sess] of sessionStore.sessions.entries()) {
      if (sess.revoked || now > sess.expiresAt) {
        sessionStore.sessions.delete(sid);
        prunedMemory += 1;
      }
    }
  }

  let prunedDb = 0;
  if (db && typeof db.query === 'function') {
    const r = await db.query(
      `DELETE FROM user_sessions WHERE revoked = TRUE OR expires_at < NOW()`
    ).catch(() => ({ rowCount: 0 }));
    prunedDb = r.rowCount || 0;
  }

  logger.info('session_cleanup_complete', { prunedMemory, prunedDb });
  return { prunedMemory, prunedDb };
}

module.exports = { runSessionCleanup };
