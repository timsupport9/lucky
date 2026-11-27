/**
 * ExpertHub Package 2 Frontend UI Loader & Registry Extension
 */
(function (global) {
  'use strict';

  const PKG2_SCRIPTS = [
    '/js/components/session-whiteboard.js',
    '/js/components/open-badge-verifier.js'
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

  global.EHPackage2Views = {
    scripts: PKG2_SCRIPTS.slice(),
    async loadAll() {
      const results = [];
      for (const s of PKG2_SCRIPTS) results.push(await loadScript(s));
      return results;
    },
    get(key) {
      const map = {
        'session-whiteboard': global.EHSessionWhiteboard,
        'open-badge-verifier': global.EHOpenBadgeVerifier
      };
      return map[key] || null;
    }
  };
})(window);
