/**
 * ExpertHub Package 6 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG6_SCRIPTS = [
    '/js/dashboards/admin/payout-reconciliation.js',
    '/js/components/custom-domain-manager.js'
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

  global.EHPackage6Views = {
    scripts: PKG6_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG6_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'admin-payout-reconciliation': global.EHAdminPayoutReconciliationView,
        'custom-domain-manager': global.EHCustomDomainManager
      };
      return map[key] || null;
    }
  };
})(window);
