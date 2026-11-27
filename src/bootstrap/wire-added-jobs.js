'use strict';

/* ============================================================
   ExpertHub Consolidated Scheduled Jobs Bundle (v2)
   Registers payout reconciliation, assessment reminders,
   session cleanup, ledger audit, notification digest, and
   retention anonymizer jobs
   ============================================================ */

function tryRequire(modulePath) {
  try {
    return require(modulePath);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function startAddedJobs({
  resolveDb = () => null,
  escrowLedger = null,
  sessionStore = null,
  dispatcher = null,
  logger = console
} = {}) {
  const { runPayoutReconcile } = tryRequire('../jobs/payout-reconcile') || {};
  const { runAssessmentReminders } = tryRequire('../jobs/assessment-reminders') || {};
  const { runSessionCleanup } = tryRequire('../jobs/session-cleanup') || {};
  const { runLedgerAudit } = tryRequire('../jobs/ledger-audit') || {};
  const { runDigestSender } = tryRequire('../jobs/digest-sender') || {};
  const { runRetentionAnonymizer } = tryRequire('../jobs/retention-anonymizer') || {};

  async function tick() {
    const db = typeof resolveDb === 'function' ? resolveDb() : null;
    const tasks = [
      typeof runPayoutReconcile === 'function' ? runPayoutReconcile({ db }) : null,
      typeof runAssessmentReminders === 'function' ? runAssessmentReminders({ db }) : null,
      typeof runSessionCleanup === 'function' ? runSessionCleanup({ db, sessionStore }) : null,
      typeof runLedgerAudit === 'function' ? runLedgerAudit({ db, escrowLedger }) : null,
      typeof runDigestSender === 'function' ? runDigestSender({ dispatcher }) : null,
      typeof runRetentionAnonymizer === 'function' ? runRetentionAnonymizer({ db, dryRun: true }) : null
    ].filter(Boolean);

    for (const promise of tasks) {
      try {
        await promise;
      } catch (err) {
        if (logger && typeof logger.error === 'function') {
          logger.error('consolidated_job_error', { message: err.message });
        } else {
          console.error('[consolidatedJobError]', err);
        }
      }
    }
  }

  const timer = setInterval(tick, 60 * 60 * 1000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return {
    tick,
    stop() {
      clearInterval(timer);
    }
  };
}

module.exports = { startAddedJobs };
