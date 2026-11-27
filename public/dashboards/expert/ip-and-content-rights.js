'use strict';

(function (global) {
  async function loadIpAndContentRightsModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Intellectual Property & Content Rights...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/content-rights') : await fetch('/api/v1/content-rights').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Intellectual Property & Content Rights</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Intellectual Property & Content Rights: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.IpAndContentRightsModule = { mount: loadIpAndContentRightsModule };
})(window);
