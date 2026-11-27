'use strict';

(function (global) {
  async function loadDeveloperPortalAdminModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Developer Apps & API Lifecycle...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/developer-platform') : await fetch('/api/v1/developer-platform').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Developer Apps & API Lifecycle</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Developer Apps & API Lifecycle: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.DeveloperPortalAdminModule = { mount: loadDeveloperPortalAdminModule };
})(window);
