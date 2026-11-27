'use strict';

class MetricsRegistry {
  constructor() {
    this.counters = new Map();
    this.timings = new Map(); // name -> { count, sumMs, minMs, maxMs }
  }

  increment(name, value = 1, labels = {}) {
    const labelKey = Object.keys(labels)
      .sort()
      .map((k) => `${k}=${labels[k]}`)
      .join(',');
    const key = labelKey ? `${name}{${labelKey}}` : String(name);
    const inc = Number(value) || 1;
    this.counters.set(key, (this.counters.get(key) || 0) + inc);
    return this.counters.get(key);
  }

  observeTiming(name, durationMs) {
    const key = String(name);
    const ms = Math.max(0, Number(durationMs) || 0);
    const current = this.timings.get(key) || { count: 0, sumMs: 0, minMs: Infinity, maxMs: 0 };
    current.count += 1;
    current.sumMs += ms;
    current.minMs = Math.min(current.minMs, ms);
    current.maxMs = Math.max(current.maxMs, ms);
    this.timings.set(key, current);
    return current;
  }

  snapshot() {
    const timingsObj = {};
    for (const [k, v] of this.timings.entries()) {
      timingsObj[k] = {
        count: v.count,
        sumMs: Number(v.sumMs.toFixed(2)),
        avgMs: v.count > 0 ? Number((v.sumMs / v.count).toFixed(2)) : 0,
        minMs: v.count > 0 ? Number(v.minMs.toFixed(2)) : 0,
        maxMs: Number(v.maxMs.toFixed(2))
      };
    }

    return {
      counters: Object.fromEntries(this.counters.entries()),
      timings: timingsObj,
      collectedAt: new Date().toISOString()
    };
  }

  reset() {
    this.counters.clear();
    this.timings.clear();
  }
}

module.exports = { MetricsRegistry, metricsRegistry: new MetricsRegistry() };
