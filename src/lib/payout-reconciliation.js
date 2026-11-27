'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

class PayoutReconciliationEngine {
  constructor() {
    this.runs = [];
  }

  reconcileBatch({ runBy = 'system', currency = 'KES', entries = [] } = {}) {
    if (!Array.isArray(entries) || entries.length === 0) {
      throw new ValidationError('At least one payout reconciliation entry is required');
    }

    let expectedTotal = 0;
    let settledTotal = 0;
    let matchedCount = 0;
    let discrepancyCount = 0;
    const itemResults = [];

    entries.forEach((item, idx) => {
      const payoutId = String(item.payoutId || `po_${idx + 1}`);
      const expected = round2(item.expectedAmount);
      const settled = round2(item.settledAmount);
      const diff = round2(settled - expected);

      expectedTotal = round2(expectedTotal + expected);
      settledTotal = round2(settledTotal + settled);

      const balanced = Math.abs(diff) < 0.01;
      if (balanced) {
        matchedCount += 1;
      } else {
        discrepancyCount += 1;
      }

      itemResults.push({
        payoutId,
        expectedAmount: expected,
        settledAmount: settled,
        variance: diff,
        status: balanced ? 'matched' : 'discrepancy'
      });
    });

    const totalVariance = round2(settledTotal - expectedTotal);
    const run = {
      id: `recon_${crypto.randomBytes(8).toString('hex')}`,
      runBy: String(runBy),
      currency: String(currency || 'KES').toUpperCase(),
      expectedTotal,
      settledTotal,
      varianceAmount: totalVariance,
      matchedCount,
      discrepancyCount,
      status: discrepancyCount === 0 ? 'balanced' : 'variance_detected',
      items: itemResults,
      executedAt: new Date().toISOString()
    };

    this.runs.push(run);
    return run;
  }

  listRuns() {
    return this.runs.slice().reverse();
  }
}

const payoutReconciliationEngine = new PayoutReconciliationEngine();

module.exports = {
  PayoutReconciliationEngine,
  payoutReconciliationEngine
};
