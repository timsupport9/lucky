'use strict';

(function (global) {
  async function loadExamProctoringModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Examination Integrity & Proctoring...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/examination-integrity') : await fetch('/api/v1/examination-integrity').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Examination Integrity & Proctoring</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Examination Integrity & Proctoring: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.ExamProctoringModule = { mount: loadExamProctoringModule };
})(window);
