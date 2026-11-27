#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');
const indexFile = path.join(publicDir, 'index.html');

if (!fs.existsSync(indexFile)) {
  console.error(`[FAIL] Missing ${path.relative(root, indexFile)}`);
  process.exit(1);
}

const html = fs.readFileSync(indexFile, 'utf8');
const refs = [];
const scriptRe = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
const linkRe = /<link\b[^>]*\bhref\s*=\s*["']([^"']+\.css(?:\?[^"']*)?)["'][^>]*>/gi;
let match;

while ((match = scriptRe.exec(html))) refs.push({ type: 'script', value: match[1] });
while ((match = linkRe.exec(html))) refs.push({ type: 'stylesheet', value: match[1] });

const missing = [];
const checked = new Set();

for (const ref of refs) {
  const value = ref.value;
  if (/^(https?:)?\/\//i.test(value) || /^(data:|blob:|javascript:)/i.test(value)) continue;
  if (value.startsWith('/socket.io/')) continue; // served by Socket.IO, not public/
  const pathname = value.split('?')[0].split('#')[0].replace(/^\/+/, '');
  const diskPath = path.resolve(publicDir, pathname);

  if (!diskPath.startsWith(publicDir + path.sep)) {
    missing.push({ ...ref, reason: 'path escapes public directory' });
    continue;
  }
  if (checked.has(diskPath)) continue;
  checked.add(diskPath);

  if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
    missing.push({ ...ref, reason: `not found at ${path.relative(root, diskPath)}` });
  }
}

console.log(`Frontend entry: ${path.relative(root, indexFile)}`);
console.log(`References checked: ${checked.size}`);
console.log(`JavaScript references: ${refs.filter(x => x.type === 'script').length}`);
console.log(`Stylesheet references: ${refs.filter(x => x.type === 'stylesheet').length}`);

if (missing.length) {
  console.error(`\nMissing references (${missing.length}):`);
  for (const item of missing) console.error(` - ${item.type}: ${item.value} (${item.reason})`);
  process.exit(1);
}

console.log('[PASS] All local script and stylesheet references exist.');
