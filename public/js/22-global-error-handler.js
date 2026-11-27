(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const errors = [];

  function report(entry) {
    const payload = Object.assign({ timestamp: new Date().toISOString(), href: window.location.href }, entry);
    errors.push(payload);
    if (errors.length > 100) errors.shift();
    if (navigator.onLine) {
      fetch('/api/telemetry/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
  }

  window.addEventListener('error', (e) => {
    report({ type: 'error', message: e.message || 'Script error', file: e.filename || '', line: e.lineno || 0 });
  });

  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    report({ type: 'unhandledrejection', message: r && r.message ? r.message : String(r || 'Rejection') });
  });

  ext.globalErrorHandler = {
    loadedAt: new Date().toISOString(),
    getErrors: () => errors.slice(),
    capture: (err, meta) => report({ type: 'captured', message: err && err.message ? err.message : String(err), meta: meta || null }),
  };
})();
