(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const KEY = 'eh_privacy_consent';
  const base = { essential: true, analytics: false, personalization: false, marketing: false, updatedAt: null };

  function load() {
    try { return Object.assign({}, base, JSON.parse(localStorage.getItem(KEY) || '{}'), { essential: true }); }
    catch (_) { return Object.assign({}, base); }
  }

  let consent = load();

  async function save(next) {
    consent = Object.assign({}, next, { essential: true, updatedAt: new Date().toISOString() });
    try { localStorage.setItem(KEY, JSON.stringify(consent)); } catch (_) {}
    if (navigator.onLine) {
      fetch('/api/privacy/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(consent),
      }).catch(() => {});
    }
    return consent;
  }

  ext.consentManager = {
    loadedAt: new Date().toISOString(),
    getConsent: () => Object.assign({}, consent),
    setConsent: (patch) => save(Object.assign({}, consent, patch)),
    withdrawOptional: () => save({ essential: true, analytics: false, personalization: false, marketing: false }),
  };
})();
