'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function collectTestFiles(dir) {
  const full = path.resolve(dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith('.test.js'))
    .sort()
    .map((f) => path.join(dir, f));
}

function main() {
  const root = process.cwd();
  console.log('1. Running build verification...');
  execFileSync(process.execPath, [path.join(root, 'scripts/verify-build.js')], { stdio: 'inherit' });

  const testFiles = [
    ...collectTestFiles('tests/unit'),
    ...collectTestFiles('tests/integration')
  ];

  console.log(`2. Running ${testFiles.length} test suites...`);
  for (const relTest of testFiles) {
    console.log(`   -> ${relTest}`);
    execFileSync(process.execPath, [path.join(root, relTest)], { stdio: 'inherit' });
  }

  console.log('All checks passed.');
}

if (require.main === module) {
  main();
}
