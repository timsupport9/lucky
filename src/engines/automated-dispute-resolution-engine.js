'use strict';

const { ValidationError } = require('../lib/errors');

class AutomatedDisputeResolutionEngine {
  constructor(options = {}) {
    this.options = Object.assign({ threshold: 0.7, maxResults: 20 }, options);
  }

  evaluate(input = {}) {
    if (!input || typeof input !== 'object') throw new ValidationError('AutomatedDisputeResolutionEngine requires an input object');
    const signals = Array.isArray(input.signals) ? input.signals : [];
    const nums = signals.map((s) => (typeof s === 'number' ? s : Number(s && s.score))).filter(Number.isFinite);
    const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : Number(input.baseScore ?? 0.5);
    const score = Math.max(0, Math.min(1, Number(avg.toFixed(4))));
    return {
      engine: 'AutomatedDisputeResolutionEngine',
      score,
      band: score >= 0.8 ? 'high' : score >= 0.45 ? 'medium' : 'low',
      thresholdMet: score >= this.options.threshold,
      evaluatedAt: new Date().toISOString()
    };
  }

  rank(candidates = [], context = {}) {
    if (!Array.isArray(candidates)) return [];
    return candidates
      .map((c) => Object.assign({}, c, { _evaluation: this.evaluate(Object.assign({}, context, c)) }))
      .sort((a, b) => b._evaluation.score - a._evaluation.score)
      .slice(0, this.options.maxResults);
  }
}

module.exports = { AutomatedDisputeResolutionEngine };
