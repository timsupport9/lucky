'use strict';

const logger = require('../lib/logger');

async function runDigestSender({ dispatcher = null } = {}) {
  let flushedCount = 0;
  let remainingCount = 0;

  if (dispatcher && typeof dispatcher.flush === 'function') {
    const res = dispatcher.flush(100);
    flushedCount = res.flushedCount || 0;
    remainingCount = res.remainingCount || 0;
  }

  logger.info('digest_sender_complete', { flushedCount, remainingCount });
  return { flushedCount, remainingCount, ranAt: new Date().toISOString() };
}

module.exports = { runDigestSender };
