'use strict';

(function (global) {
  async function loadResearchProjectsModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Institutional Research & Innovation...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/research-innovation') : await fetch('/api/v1/research-innovation').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Institutional Research & Innovation</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Institutional Research & Innovation: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.ResearchProjectsModule = { mount: loadResearchProjectsModule };
})(window);
