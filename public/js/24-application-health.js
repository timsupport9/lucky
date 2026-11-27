(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  ext.applicationHealth = {
    loadedAt: new Date().toISOString(),
    checkHealth: async () => {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/health', { credentials: 'include' });
        return { ok: res.ok, status: res.status, latencyMs: Math.round(performance.now() - t0) };
      } catch (err) {
        return { ok: false, status: 0, error: err.message, latencyMs: Math.round(performance.now() - t0) };
      }
    },
    registeredExtensions: () => Object.keys(ext),
  };
})();
