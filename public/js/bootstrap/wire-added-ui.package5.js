/**
 * ExpertHub Package 5 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG5_SCRIPTS = [
    '/js/components/digest-preferences-widget.js',
    '/js/dashboards/institution/scheduled-reports.js'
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

  global.EHPackage5Views = {
    scripts: PKG5_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG5_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'digest-preferences': global.EHDigestPreferencesWidget,
        'institution-scheduled-reports': global.EHInstitutionScheduledReportsView
      };
      return map[key] || null;
    }
  };
})(window);
