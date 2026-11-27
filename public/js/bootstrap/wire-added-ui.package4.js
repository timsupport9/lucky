/**
 * ExpertHub Package 4 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG4_SCRIPTS = [
    '/js/dashboards/admin/observability-backups.js',
    '/js/components/referral-hub-widget.js'
  ];

  function loadScript(src) {
    return new Promise((resolve) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve({ src, loaded: true });
      const el = document.createElement('script');
      el.src = src;
      el.async = false;
      el.onload = () => resolve({ src, loaded: true });
      el.onerror = () => resolve({ src, loaded: false });
      document.body.appendChild(el);
    });
  }

  global.EHPackage4Views = {
    scripts: PKG4_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG4_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'admin-observability-backups': global.EHAdminObservabilityBackupsView,
        'referral-hub': global.EHReferralHubWidget
      };
      return map[key] || null;
    }
  };
})(window);
