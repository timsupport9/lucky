'use strict';

const crypto = require('crypto');
const logger = require('../lib/logger');

class AccountTakeoverDetection {
  constructor({ db = null } = {}) {
    this.db = db;
    this.decisions = [];
  }

  evaluate(context = {}) {
    const score = Math.min(100, Math.max(0, Number(context.riskScore ?? 5)));
    const action = score >= 80 ? 'deny' : score >= 50 ? 'step_up_auth' : 'allow';
    const record = { id: `sec_${crypto.randomBytes(5).toString('hex')}`, control: 'AccountTakeoverDetection', score, action, evaluatedAt: new Date().toISOString() };
    this.decisions.push(record);
    if (action !== 'allow') logger.warn('security_decision', record);
    return record;
  }
}

module.exports = { AccountTakeoverDetection };
