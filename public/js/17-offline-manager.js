(function () {
  'use strict';
  const ext = window.EHShellExtensions = window.EHShellExtensions || {};
  const QUEUE_KEY = 'eh_offline_sync_queue';

  function readQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (_) { return []; }
  }
  function saveQueue(items) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(items)); } catch (_) {}
  }

  async function syncNow() {
    if (!navigator.onLine) return { synced: 0, pending: readQueue().length };
    const queue = readQueue();
    const failed = [];
    let synced = 0;
    for (const item of queue) {
      try {
        const res = await fetch(item.url, {
          method: item.method || 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json' }, item.headers || {}),
          credentials: 'include',
          body: item.body ? JSON.stringify(item.body) : undefined,
        });
        if (res.ok) synced += 1;
        else failed.push(item);
      } catch (_) {
        failed.push(item);
      }
    }
    saveQueue(failed);
    return { synced, pending: failed.length };
  }

  window.addEventListener('online', () => { syncNow(); });

  ext.offlineManager = {
    loadedAt: new Date().toISOString(),
    isOnline: () => Boolean(navigator.onLine),
    queueAction: (action) => { const q = readQueue(); q.push(Object.assign({ queuedAt: new Date().toISOString() }, action)); saveQueue(q); return q.length; },
    syncNow,
    getPendingCount: () => readQueue().length,
  };
})();
