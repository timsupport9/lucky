/**
 * ExpertHub Package 3 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG3_SCRIPTS = [
    '/js/dashboards/institution/sso-bulk-onboarding.js',
    '/js/components/smart-expert-matcher.js'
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

  global.EHPackage3Views = {
    scripts: PKG3_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG3_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'institution-sso-bulk': global.EHInstitutionSsoBulkView,
        'smart-expert-matcher': global.EHSmartExpertMatcher
      };
      return map[key] || null;
    }
  };
})(window);
