'use strict';

(function (global) {
  async function loadOrganizationHierarchyModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Branches & Departments Management...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/organizations') : await fetch('/api/v1/organizations').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Branches & Departments Management</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Branches & Departments Management: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.OrganizationHierarchyModule = { mount: loadOrganizationHierarchyModule };
})(window);
