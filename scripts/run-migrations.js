'use strict';

const fs = require('fs');
const path = require('path');

function listMigrationFiles(migrationsDir = path.resolve(process.cwd(), 'database/migrations')) {
  if (!fs.existsSync(migrationsDir)) return [];
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((file) => {
      const fullPath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(fullPath, 'utf8');
      return { file, fullPath, bytes: Buffer.byteLength(sql, 'utf8'), sql };
    });
}

async function applyMigrations({ db = null, dryRun = true, migrationsDir } = {}) {
  const items = listMigrationFiles(migrationsDir);
  const executed = [];

  for (const item of items) {
    if (dryRun || !db || typeof db.query !== 'function') {
      executed.push({ file: item.file, bytes: item.bytes, mode: dryRun ? 'dry-run' : 'no-db' });
      continue;
    }

    await db.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`
    );

    const existing = await db.query(
      `SELECT filename FROM schema_migrations WHERE filename = $1`,
      [item.file]
    ).catch(() => ({ rows: [] }));

    if (existing.rows && existing.rows.length > 0) {
      executed.push({ file: item.file, bytes: item.bytes, mode: 'skipped-already-applied' });
      continue;
    }

    await db.query(item.sql);
    await db.query(
      `INSERT INTO schema_migrations (filename) VALUES ($1)`,
      [item.file]
    );
    executed.push({ file: item.file, bytes: item.bytes, mode: 'applied' });
  }

  return { count: items.length, executed };
}

if (require.main === module) {
  const applyFlag = process.argv.includes('--apply');
  applyMigrations({ dryRun: !applyFlag })
    .then((res) => {
      console.log(JSON.stringify({ ok: true, dryRun: !applyFlag, ...res }, null, 2));
    })
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}

module.exports = { listMigrationFiles, applyMigrations };
