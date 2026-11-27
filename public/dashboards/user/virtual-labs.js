'use strict';

(function (global) {
  async function loadVirtualLabsModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Virtual Laboratories & Sandbox Submissions...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/virtual-laboratories') : await fetch('/api/v1/virtual-laboratories').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Virtual Laboratories & Sandbox Submissions</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Virtual Laboratories & Sandbox Submissions: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.VirtualLabsModule = { mount: loadVirtualLabsModule };
})(window);
