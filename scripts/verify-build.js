'use strict';

const fs = require('fs');
const path = require('path');
const { STRAY_CANDIDATES } = require('./cleanup-stray-files');
const { checkRouteDirectories } = require('./check-routes');

function verifyBuild(rootDir = process.cwd()) {
  const issues = [];

  // 1. Check required directories
  for (const dir of ['public', 'src']) {
    if (!fs.existsSync(path.join(rootDir, dir))) {
      issues.push(`Missing required directory: ${dir}`);
    }
  }

  // 2. Check for lingering stray files
  for (const rel of STRAY_CANDIDATES) {
    if (fs.existsSync(path.join(rootDir, rel))) {
      issues.push(`Stray candidate still present: ${rel}`);
    }
  }

  // 3. Check duplicate institution route directories
  const routeCheck = checkRouteDirectories(rootDir);
  if (routeCheck.mismatches.length > 0) {
    issues.push(`Institution route directory drift detected: ${JSON.stringify(routeCheck.mismatches)}`);
  }

  return {
    ok: issues.length === 0,
    issues
  };
}

if (require.main === module) {
  const result = verifyBuild(process.cwd());
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

module.exports = { verifyBuild };
