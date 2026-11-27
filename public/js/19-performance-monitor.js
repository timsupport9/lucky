(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const state = { loadedAt: new Date().toISOString(), marks: [], navigation: null };

  window.addEventListener('load', () => {
    const entries = performance.getEntriesByType && performance.getEntriesByType('navigation');
    if (entries && entries[0]) {
      state.navigation = {
        domReadyMs: Math.round(entries[0].domContentLoadedEventEnd - entries[0].startTime),
        loadCompleteMs: Math.round(entries[0].loadEventEnd - entries[0].startTime),
      };
    }
  });

  ext.performanceMonitor = {
    loadedAt: state.loadedAt,
    mark: (name, meta) => { const m = { name, meta: meta || null, ts: performance.now() }; state.marks.push(m); return m; },
    getMetrics: () => Object.assign({}, state, { marks: state.marks.slice(-50) }),
  };
})();
