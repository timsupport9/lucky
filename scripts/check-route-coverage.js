#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function checkRouteCoverage(rootDir = process.cwd()) {
  const routesDir = path.join(rootDir, 'src', 'routes');
  const indexFile = path.join(routesDir, 'index.js');
  const errors = [];
  if (!fs.existsSync(routesDir) || !fs.existsSync(indexFile)) {
    return { ok: false, errors: ['Missing src/routes or src/routes/index.js'] };
  }
  const indexSrc = fs.readFileSync(indexFile, 'utf8');
  const files = fs.readdirSync(routesDir).filter((f) => f.endsWith('.js') && f !== 'index.js');
  for (const file of files) {
    const base = file.replace(/\.js$/, '');
    if (!indexSrc.includes(base)) {
      errors.push(`Route module not wired in src/routes/index.js: ${file}`);
    }
  }
  return { ok: errors.length === 0, totalModules: files.length, errors };
}

if (require.main === module) {
  const res = checkRouteCoverage();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { checkRouteCoverage };
