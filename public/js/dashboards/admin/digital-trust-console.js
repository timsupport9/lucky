'use strict';

(function (global) {
  async function loadDigitalTrustConsoleModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Digital Trust & Risk Scoring...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/digital-trust') : await fetch('/api/v1/digital-trust').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Digital Trust & Risk Scoring</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Digital Trust & Risk Scoring: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.DigitalTrustConsoleModule = { mount: loadDigitalTrustConsoleModule };
})(window);
