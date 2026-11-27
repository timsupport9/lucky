'use strict';

(function (global) {
  async function loadMultiRegionControlModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Multi-Region & Expansion Control...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/multi-region') : await fetch('/api/v1/multi-region').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Multi-Region & Expansion Control</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Multi-Region & Expansion Control: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.MultiRegionControlModule = { mount: loadMultiRegionControlModule };
})(window);
