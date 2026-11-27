(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  ext.pushNotifications = {
    loadedAt: new Date().toISOString(),
    isSupported: () => 'Notification' in window && 'serviceWorker' in navigator,
    getPermission: () => ('Notification' in window ? Notification.permission : 'unsupported'),
    requestPermission: async () => ('Notification' in window ? Notification.requestPermission() : 'unsupported'),
    subscribe: async (vapidKey) => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok: false, reason: 'unsupported' };
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return { ok: false, reason: perm };
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey || undefined });
      return { ok: true, subscription };
    },
  };
})();
