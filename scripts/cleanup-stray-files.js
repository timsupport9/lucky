'use strict';

const fs = require('fs');
const path = require('path');

const STRAY_CANDIDATES = [
  'src/Jm',
  'src/bootstrap/Mp',
  'src/config/Jm',
  'src/demo/Dr',
  'src/lib/Fir',
  'src/routes/Min',
  'src/routes/institution/Oj',
  'src/routes/institutions/Mon'
];

function runCleanup(rootDir = process.cwd(), { dryRun = true } = {}) {
  const report = [];

  for (const rel of STRAY_CANDIDATES) {
    const fullPath = path.resolve(rootDir, rel);
    if (!fs.existsSync(fullPath)) {
      report.push({ path: rel, status: 'absent' });
      continue;
    }

    const stat = fs.statSync(fullPath);
    if (stat.isFile() && stat.size <= 32) {
      if (!dryRun) {
        fs.unlinkSync(fullPath);
      }
      report.push({
        path: rel,
        sizeBytes: stat.size,
        status: dryRun ? 'would_remove' : 'removed'
      });
    } else {
      report.push({
        path: rel,
        sizeBytes: stat.size,
        status: 'skipped_non_trivial'
      });
    }
  }

  return report;
}

if (require.main === module) {
  const applyFlag = process.argv.includes('--apply');
  const results = runCleanup(process.cwd(), { dryRun: !applyFlag });
  console.log(JSON.stringify({ mode: applyFlag ? 'apply' : 'dry-run', results }, null, 2));
}

module.exports = { STRAY_CANDIDATES, runCleanup };
