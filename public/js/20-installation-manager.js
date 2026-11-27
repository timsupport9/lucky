(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  let deferredEvent = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredEvent = e;
    window.dispatchEvent(new CustomEvent('eh:pwa-install-ready'));
  });

  ext.installationManager = {
    loadedAt: new Date().toISOString(),
    canInstall: () => Boolean(deferredEvent),
    isStandalone: () => window.matchMedia('(display-mode: standalone)').matches || Boolean(window.navigator.standalone),
    promptInstall: async () => {
      if (!deferredEvent) return { outcome: 'unavailable' };
      deferredEvent.prompt();
      const choice = await deferredEvent.userChoice;
      deferredEvent = null;
      return choice;
    },
  };
})();
