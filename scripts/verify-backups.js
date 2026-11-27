'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function inspectBackupArtifacts(backupDir = path.resolve(process.cwd(), 'backups')) {
  if (!fs.existsSync(backupDir)) {
    return { exists: false, backupDir, artifacts: [] };
  }

  const entries = fs
    .readdirSync(backupDir)
    .filter((f) => /\.(sql|dump|tar|gz|json)$/i.test(f))
    .sort()
    .map((file) => {
      const fullPath = path.join(backupDir, file);
      const stat = fs.statSync(fullPath);
      const buf = fs.readFileSync(fullPath);
      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      return {
        file,
        bytes: stat.size,
        modifiedAt: stat.mtime.toISOString(),
        sha256,
        nonEmpty: stat.size > 0
      };
    });

  return { exists: true, backupDir, artifacts: entries };
}

if (require.main === module) {
  const report = inspectBackupArtifacts();
  console.log(JSON.stringify({ ok: true, ...report }, null, 2));
}

module.exports = { inspectBackupArtifacts };
