#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function generateApiDocumentation(rootDir = process.cwd()) {
  const routesDir = path.join(rootDir, 'src', 'routes');
  const outPath = path.join(rootDir, 'docs', 'generated-api-reference.md');
  if (!fs.existsSync(routesDir)) {
    return { ok: false, errors: [`Missing routes directory: ${routesDir}`] };
  }
  const routes = [];
  for (const file of fs.readdirSync(routesDir).filter((f) => f.endsWith('.js')).sort()) {
    const src = fs.readFileSync(path.join(routesDir, file), 'utf8');
    for (const m of src.matchAll(/router\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/gi)) {
      routes.push({ method: m[1].toUpperCase(), path: m[2], file });
    }
  }
  const md = [
    '# ExpertHub Generated API Reference',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '| Method | Route | File |',
    '| --- | --- | --- |',
    ...routes.map((r) => `| ${r.method} | \`${r.path}\` | \`${r.file}\` |`),
    '',
  ].join('\n');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, md, 'utf8');
  return { ok: true, routesDiscovered: routes.length, outPath };
}

if (require.main === module) {
  const res = generateApiDocumentation();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { generateApiDocumentation };
