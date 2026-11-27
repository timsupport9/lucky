/**
 * ExpertHub Package 1 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG1_SCRIPTS = [
    '/js/components/mfa-setup-modal.js',
    '/js/components/gateway-checkout-modal.js',
    '/js/dashboards/admin/webhook-dlq.js'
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

  global.EHPackage1Views = {
    scripts: PKG1_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG1_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'mfa-security': global.EHMfaSecurityWidget,
        'gateway-checkout': global.EHGatewayCheckout,
        'admin-webhook-dlq': global.EHAdminWebhookDlqView
      };
      return map[key] || null;
    }
  };
})(window);
