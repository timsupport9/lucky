/**
 * ExpertHub Package 7 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG7_SCRIPTS = [
    '/js/dashboards/admin/webhook-quarantine-console.js',
    '/js/components/release-manifest-badge.js'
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

  global.EHPackage7Views = {
    scripts: PKG7_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG7_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'admin-webhook-quarantine': global.EHAdminWebhookQuarantineView,
        'release-manifest-badge': global.EHReleaseManifestBadge
      };
      return map[key] || null;
    }
  };
})(window);
