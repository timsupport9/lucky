'use strict';

(function (global) {
  async function loadTimetableOptimizerModule(container, apiClient) {
    if (!container) return;
    container.innerHTML = '<div class="eh-loading">Loading Automated Timetable Optimization...</div>';
    try {
      const res = apiClient ? await apiClient.get('/api/v1/timetable-optimization') : await fetch('/api/v1/timetable-optimization').then((r) => r.json());
      const items = (res && res.data) || [];
      container.innerHTML = `
        <section class="eh-module-card">
          <header class="eh-module-header">
            <h2>Automated Timetable Optimization</h2>
            <span class="eh-badge">${items.length} records</span>
          </header>
          <div class="eh-module-body">
            <pre>${JSON.stringify(items, null, 2)}</pre>
          </div>
        </section>
      `;
    } catch (err) {
      container.innerHTML = `<div class="eh-error">Failed to load Automated Timetable Optimization: ${err.message}</div>`;
    }
  }

  global.ExpertHubModules = global.ExpertHubModules || {};
  global.ExpertHubModules.TimetableOptimizerModule = { mount: loadTimetableOptimizerModule };
})(window);
