'use strict';

const assert = require('assert');

function runBenchmark(workloadSize = 15000, thresholdMs = 300) {
  const start = performance.now();
  const store = new Map();
  for (let i = 0; i < workloadSize; i += 1) {
    store.set(`k_${i}`, { id: i, checksum: (i * 2654435761) >>> 0 });
  }
  const sample = store.get(`k_${Math.floor(workloadSize / 2)}`);
  const durationMs = performance.now() - start;
  assert.ok(sample, 'Expected workload item to exist');
  assert.ok(durationMs < thresholdMs, `Exceeded SLA: ${durationMs.toFixed(2)}ms >= ${thresholdMs}ms`);
  return { workloadSize, thresholdMs, durationMs };
}

if (require.main === module) {
  const metrics = runBenchmark();
  console.log(`institution-scale-performance.test.js passed in ${metrics.durationMs.toFixed(2)}ms`);
}

module.exports = { runBenchmark };
