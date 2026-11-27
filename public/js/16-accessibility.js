(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const KEY = 'eh_accessibility_prefs';
  const defaults = { highContrast: false, reducedMotion: false, fontScale: 1 };

  function load() {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (_) { return Object.assign({}, defaults); }
  }

  function apply(prefs) {
    const root = document.documentElement;
    root.classList.toggle('eh-high-contrast', Boolean(prefs.highContrast));
    root.classList.toggle('eh-reduced-motion', Boolean(prefs.reducedMotion));
    root.style.setProperty('--eh-font-scale', String(prefs.fontScale || 1));
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  let state = load();
  apply(state);

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.key.toLowerCase() === 'a') {
      state = Object.assign({}, state, { highContrast: !state.highContrast });
      apply(state);
    }
  });

  ext.accessibility = {
    loadedAt: new Date().toISOString(),
    getPreferences: () => Object.assign({}, state),
    updatePreferences: (patch) => { state = Object.assign({}, state, patch || {}); apply(state); return state; },
  };
})();
