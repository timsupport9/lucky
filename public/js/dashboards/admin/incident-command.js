'use strict';

(function (global) {
  async function loadIncidentCommandModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Incident & Vulnerability Command Center...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/incident-management') : await fetch('/api/v1/incident-management').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Incident & Vulnerability Command Center</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Incident & Vulnerability Command Center: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.IncidentCommandModule = { mount: loadIncidentCommandModule };
})(window);
