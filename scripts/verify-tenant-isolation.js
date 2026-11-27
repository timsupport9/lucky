#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function verifyTenantIsolation(srcDir = path.resolve(process.cwd(), 'src')) {
  const errors = [];
  if (!fs.existsSync(srcDir)) {
    return { ok: false, errors: [`Missing src directory: ${srcDir}`] };
  }
  const scan = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) scan(full);
      else if (ent.name.endsWith('.js')) {
        const code = fs.readFileSync(full, 'utf8');
        if (/req\.(?:body|query)\.tenantId/.test(code) && !/tenant/i.test(code.replace(/req\.(?:body|query)\.tenantId/g, ''))) {
          errors.push(`Unvalidated client tenantId usage in ${path.relative(process.cwd(), full)}`);
        }
      }
    }
  };
  scan(srcDir);
  return { ok: errors.length === 0, errors, checkedAt: new Date().toISOString() };
}

if (require.main === module) {
  const res = verifyTenantIsolation();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { verifyTenantIsolation };
