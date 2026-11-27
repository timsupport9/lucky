'use strict';

const fs = require('fs');
const path = require('path');

function checkRouteDirectories(rootDir = process.cwd()) {
  const singularDir = path.join(rootDir, 'src', 'routes', 'institution');
  const pluralDir = path.join(rootDir, 'src', 'routes', 'institutions');

  const report = {
    singularExists: fs.existsSync(singularDir),
    pluralExists: fs.existsSync(pluralDir),
    mismatches: []
  };

  if (report.singularExists && report.pluralExists) {
    const singularFiles = fs.readdirSync(singularDir).filter((f) => f.endsWith('.js')).sort();
    const pluralFiles = fs.readdirSync(pluralDir).filter((f) => f.endsWith('.js')).sort();

    const allNames = Array.from(new Set([...singularFiles, ...pluralFiles]));
    for (const name of allNames) {
      const p1 = path.join(singularDir, name);
      const p2 = path.join(pluralDir, name);
      if (!fs.existsSync(p1) || !fs.existsSync(p2)) {
        report.mismatches.push({ file: name, reason: 'missing_in_one_directory' });
        continue;
      }
      const c1 = fs.readFileSync(p1, 'utf8');
      const c2 = fs.readFileSync(p2, 'utf8');
      if (c1 !== c2) {
        report.mismatches.push({ file: name, reason: 'content_differs' });
      }
    }
  }

  return report;
}

if (require.main === module) {
  const out = checkRouteDirectories(process.cwd());
  console.log(JSON.stringify(out, null, 2));
  if (out.mismatches.length > 0) {
    process.exitCode = 1;
  }
}

module.exports = { checkRouteDirectories };
