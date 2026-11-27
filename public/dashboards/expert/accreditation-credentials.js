'use strict';

(function (global) {
  async function loadAccreditationCredentialsModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Professional Accreditation Verification...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/professional-accreditation') : await fetch('/api/v1/professional-accreditation').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Professional Accreditation Verification</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Professional Accreditation Verification: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.AccreditationCredentialsModule = { mount: loadAccreditationCredentialsModule };
})(window);
