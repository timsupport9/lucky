#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

function verifyPublicEntrypoint(publicDir = path.resolve(process.cwd(), 'public')) {
  const errors = [];
  const indexHtml = path.join(publicDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    return { ok: false, errors: [`Missing entrypoint: ${indexHtml}`] };
  }
  const html = fs.readFileSync(indexHtml, 'utf8');
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push('Missing non-empty <title> in public/index.html');

  const refs = [...html.matchAll(/(?:src|href)=["'](\/?[^"'?#]+)["']/gi)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:)?\/\//i.test(ref) || ref.startsWith('data:') || ref.startsWith('#')) continue;
    const target = path.join(publicDir, ref.replace(/^\/+/, ''));
    if (!fs.existsSync(target)) errors.push(`Broken asset reference in index.html: ${ref}`);
  }
  return { ok: errors.length === 0, checkedRefs: refs.length, errors, checkedAt: new Date().toISOString() };
}

if (require.main === module) {
  const res = verifyPublicEntrypoint();
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { verifyPublicEntrypoint };
