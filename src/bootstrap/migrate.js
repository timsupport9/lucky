'use strict';

const fs = require('fs');
const path = require('path');
const logger = require('../lib/logger');

async function runMigrations(db, migrationsDir = null) {
  const dir = migrationsDir || path.resolve(process.cwd(), 'database', 'migrations');
  if (!fs.existsSync(dir)) {
    logger.info('migrations_dir_absent', { dir });
    return { applied: [] };
  }

  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const appliedRes = await db.query('SELECT id FROM schema_migrations');
  const rows = appliedRes.rows || appliedRes || [];
  const appliedSet = new Set(rows.map((r) => r.id));

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const newlyApplied = [];
  for (const file of files) {
    if (appliedSet.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    logger.info('applying_migration', { file });
    await db.query(sql);
    await db.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
    newlyApplied.push(file);
  }

  logger.info('migrations_complete', { newlyAppliedCount: newlyApplied.length });
  return { applied: newlyApplied };
}

module.exports = { runMigrations };
