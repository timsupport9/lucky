'use strict';

/**
 * ExpertHub Background Job: learner-intervention-alerts.js
 * Identify at-risk learners requiring academic or pastoral intervention
 */
const crypto = require('crypto');

function buildIdempotencyKey(jobName, runDate, recordId) {
  return crypto.createHash('sha256').update(`${jobName}:${runDate}:${recordId}`).digest('hex');
}

async function run({ db, logger, notifier, dryRun = false, batchSize = 100, now = new Date() } = {}) {
  const jobName = 'learner-intervention-alerts';
  const runDate = now.toISOString().slice(0, 10);
  const log = logger || console;
  const summary = {
    job: jobName,
    runDate,
    dryRun: Boolean(dryRun),
    processed: 0,
    skipped: 0,
    failed: 0,
    startedAt: now.toISOString(),
    completedAt: null,
  };

  if (!db || typeof db.query !== 'function') {
    summary.completedAt = new Date().toISOString();
    return summary;
  }

  const execTx = typeof db.transaction === 'function' ? (fn) => db.transaction(fn) : async (fn) => fn(db);

  try {
    const { rows } = await db.query(
      `SELECT * FROM academic_progress_snapshots
       WHERE status IN ('pending', 'active', 'eligible', 'open', 'settled')
       ORDER BY id ASC
       LIMIT $1`,
      [batchSize]
    );

    for (const row of rows || []) {
      if (!row || !row.id) {
        summary.skipped += 1;
        continue;
      }
      const idemKey = buildIdempotencyKey(jobName, runDate, row.id);
      try {
        if (dryRun) {
          summary.processed += 1;
          continue;
        }
        const status = await execTx(async (tx) => {
          const dup = await tx.query(
            `SELECT id FROM learner_interventions WHERE idempotency_key = $1 LIMIT 1`,
            [idemKey]
          );
          if (dup.rows && dup.rows.length > 0) return 'skipped';

          await tx.query(
            `INSERT INTO learner_interventions (record_id, idempotency_key, processed_at, metadata)
             VALUES ($1, $2, $3, $4::jsonb)
             ON CONFLICT (idempotency_key) DO NOTHING`,
            [row.id, idemKey, now.toISOString(), JSON.stringify({ job: jobName, source: 'academic_progress_snapshots' })]
          );
          return 'processed';
        });

        if (status === 'skipped') {
          summary.skipped += 1;
        } else {
          summary.processed += 1;
          if (notifier && typeof notifier.dispatch === 'function') {
            await notifier.dispatch({
              type: `${jobName}.processed`,
              tenantId: row.tenant_id || null,
              recipientId: row.user_id || row.owner_id || null,
              payload: { recordId: row.id, runDate },
            });
          }
        }
      } catch (err) {
        summary.failed += 1;
        log.error(`[${jobName}] Record ${row.id} failed: ${err.message}`);
      }
    }
  } finally {
    summary.completedAt = new Date().toISOString();
    log.info(`[${jobName}] Finished: ${JSON.stringify(summary)}`);
  }

  return summary;
}

module.exports = { run, buildIdempotencyKey };
