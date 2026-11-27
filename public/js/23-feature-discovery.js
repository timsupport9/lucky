(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const KEY = 'eh_completed_guides';

  function list() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) { return []; }
  }

  ext.featureDiscovery = {
    loadedAt: new Date().toISOString(),
    isCompleted: (guideId) => list().includes(guideId),
    completeGuide: (guideId) => {
      const next = [...new Set([...list(), guideId])];
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (_) {}
      return next;
    },
    resetGuides: () => { try { localStorage.removeItem(KEY); } catch (_) {} },
  };
})();
