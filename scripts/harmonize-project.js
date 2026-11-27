#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const STRAY_FILES = [
  'src/Jm',
  'src/bootstrap/Mp',
  'src/config/Jm',
  'src/demo/Dr',
  'src/lib/Fir',
  'src/routes/Min',
  'src/routes/institution/Oj',
  'src/routes/institutions/Mon',
];

for (const rel of STRAY_FILES) {
  const full = path.join(ROOT, rel);
  if (fs.existsSync(full)) {
    fs.unlinkSync(full);
    console.log('[cleaned]', rel);
  }
}

const pluralDir = path.join(ROOT, 'src/routes/institutions');
const singularDir = path.join(ROOT, 'src/routes/institution');
if (fs.existsSync(pluralDir)) {
  for (const file of fs.readdirSync(pluralDir)) {
    const srcFile = path.join(pluralDir, file);
    const dstFile = path.join(singularDir, file);
    if (!fs.existsSync(dstFile)) {
      fs.copyFileSync(srcFile, dstFile);
      console.log('[merged]', `src/routes/institution/${file}`);
    }
  }
  fs.rmSync(pluralDir, { recursive: true, force: true });
  console.log('[removed duplicate dir] src/routes/institutions');
}

const indexHtmlPath = path.join(ROOT, 'public/index.html');
if (fs.existsSync(indexHtmlPath)) {
  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  html = html.replace(/src="\/(dashboards\/[^"]+)"/g, 'src="$1"');
  html = html.replace(/src="\/(js\/[^"]+)"/g, 'src="$1"');

  const pagesDir = path.join(ROOT, 'public/js/public/pages');
  if (fs.existsSync(pagesDir)) {
    const pageTags = fs.readdirSync(pagesDir)
      .filter(f => f.endsWith('.js'))
      .map(f => `js/public/pages/${f}`)
      .filter(rel => !html.includes(rel))
      .map(rel => `<script src="${rel}"></script>`)
      .join('\n');

    if (pageTags) {
      html = html.replace(
        '<script src="js/public/landing/index.js"></script>',
        `${pageTags}\n<script src="js/public/landing/index.js"></script>`
      );
      console.log('[registered missing public pages in index.html]');
    }
  }

  const harmonizerTag = '<script src="js/bootstrap/dashboard-harmonizer.js"></script>';
  if (!html.includes('dashboard-harmonizer.js')) {
    html = html.replace(
      '<script src="js/15-router.js"></script>',
      `${harmonizerTag}\n<script src="js/15-router.js"></script>`
    );
    console.log('[injected dashboard-harmonizer.js into index.html]');
  }

  fs.writeFileSync(indexHtmlPath, html, 'utf8');
}

const bootstrapDir = path.join(ROOT, 'public/js/bootstrap');
if (fs.existsSync(bootstrapDir)) {
  for (const file of fs.readdirSync(bootstrapDir)) {
    if (!file.startsWith('wire-added-ui') || !file.endsWith('.js')) continue;
    const full = path.join(bootstrapDir, file);
    const content = fs.readFileSync(full, 'utf8')
      .replace(/'\/(dashboards\/[^']+)'/g, "'$1'")
      .replace(/'\/(js\/[^']+)'/g, "'$1'");
    fs.writeFileSync(full, content, 'utf8');
  }
  console.log('[normalized relative paths in wire-added-ui*.js]');
}

console.log('Harmonisation complete.');
