'use strict';

(function (global) {
  async function loadOfflineSyncCenterModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Offline Sync & Conflict Resolution...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/offline-engine') : await fetch('/api/v1/offline-engine').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Offline Sync & Conflict Resolution</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Offline Sync & Conflict Resolution: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.OfflineSyncCenterModule = { mount: loadOfflineSyncCenterModule };
})(window);
