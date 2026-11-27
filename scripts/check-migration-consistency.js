#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function checkMigrationConsistency(rootDir = process.cwd()) {
  const dir = path.join(rootDir, 'database', 'migrations');
  const errors = [];
  if (!fs.existsSync(dir)) {
    return { ok: false, errors: [`Missing migrations folder: ${dir}`] };
  }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  const seen = new Set();
  for (const file of files) {
    const m = file.match(/^(\d+)_/);
    if (!m) {
      errors.push(`Migration missing numeric prefix: ${file}`);
      continue;
    }
    if (seen.has(m[1])) errors.push(`Duplicate migration sequence ${m[1]}: ${file}`);
    seen.add(m[1]);
    if (!fs.readFileSync(path.join(dir, file), 'utf8').trim()) {
      errors.push(`Empty SQL migration file: ${file}`);
    }
  }
  return { ok: errors.length === 0, migrationCount: files.length, errors };
}

if (require.main === module) {
  const res = checkMigrationConsistency();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { checkMigrationConsistency };
