'use strict';

const logger = require('../lib/logger');

const EXPECTED_TABLES = [
  'users',
  'experts',
  'courses',
  'consultations',
  'wallet_transactions',
  'notifications'
];

async function checkSchema(db) {
  if (!db || typeof db.query !== 'function') {
    return { ok: false, reason: 'DB_CLIENT_UNAVAILABLE', missingTables: [] };
  }

  const missingTables = [];
  for (const table of EXPECTED_TABLES) {
    try {
      await db.query(`SELECT 1 FROM ${table} LIMIT 1`);
    } catch (err) {
      missingTables.push(table);
    }
  }

  if (missingTables.length > 0) {
    logger.warn('schema_check_missing_tables', { missingTables });
    return { ok: false, reason: 'MISSING_TABLES', missingTables };
  }

  logger.info('schema_check_passed', { checkedTables: EXPECTED_TABLES.length });
  return { ok: true, missingTables: [] };
}

module.exports = { checkSchema, EXPECTED_TABLES };
