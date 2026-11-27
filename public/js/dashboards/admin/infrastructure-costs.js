'use strict';

(function (global) {
  async function loadInfrastructureCostsModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Infrastructure Cost Attribution...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/infrastructure-costs') : await fetch('/api/v1/infrastructure-costs').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Infrastructure Cost Attribution</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Infrastructure Cost Attribution: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.InfrastructureCostsModule = { mount: loadInfrastructureCostsModule };
})(window);
