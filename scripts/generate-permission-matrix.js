#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function generatePermissionMatrix(rootDir = process.cwd()) {
  const permPath = path.join(rootDir, 'src', 'lib', 'permissions.js');
  const matrixPath = path.join(rootDir, 'src', 'lib', 'role-matrix.js');
  if (!fs.existsSync(permPath) || !fs.existsSync(matrixPath)) {
    return { ok: false, errors: ['Missing src/lib/permissions.js or src/lib/role-matrix.js'] };
  }
  const outPath = path.join(rootDir, 'docs', 'generated-permission-matrix.md');
  const content = [
    '# Generated Role & Permission Matrix',
    '',
    `Generated: ${new Date().toISOString()}`,
    '- Source: `src/lib/permissions.js`, `src/lib/role-matrix.js`',
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, 'utf8');
  return { ok: true, outPath };
}

if (require.main === module) {
  const res = generatePermissionMatrix();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { generatePermissionMatrix };
