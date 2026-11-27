'use strict';

(function (global) {
  async function loadExperimentsConsoleModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading A/B Testing & Platform Experiments...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/experimentation') : await fetch('/api/v1/experimentation').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>A/B Testing & Platform Experiments</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load A/B Testing & Platform Experiments: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.ExperimentsConsoleModule = { mount: loadExperimentsConsoleModule };
})(window);
