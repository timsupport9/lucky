#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function checkDashboardLoaders(rootDir = process.cwd()) {
  const dirs = [
    path.join(rootDir, 'public', 'dashboards', 'user'),
    path.join(rootDir, 'public', 'dashboards', 'expert'),
    path.join(rootDir, 'public', 'js', 'dashboards', 'admin'),
    path.join(rootDir, 'public', 'js', 'dashboards', 'institution'),
  ];
  const errors = [];
  let checked = 0;

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      errors.push(`Missing dashboard folder: ${dir}`);
      continue;
    }
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
      checked += 1;
      const body = fs.readFileSync(path.join(dir, file), 'utf8');
      if (body.length < 150 || /generic placeholder/i.test(body)) {
        errors.push(`Incomplete dashboard module: ${path.relative(rootDir, path.join(dir, file))}`);
      }
    }
  }
  return { ok: errors.length === 0, checkedModules: checked, errors, checkedAt: new Date().toISOString() };
}

if (require.main === module) {
  const res = checkDashboardLoaders();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { checkDashboardLoaders };
