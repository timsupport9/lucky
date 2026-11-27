/**
 * ExpertHub Expert Activity Log (public/dashboards/expert/activity-log.js)
 */
(function (global) {
  'use strict';

  const ExpertActivityLogView = {
    render(container, entries = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Practice Activity Audit</h2>
          <div id="eh-expert-activity-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-expert-activity-table'), {
          columns: [
            { key: 'action', label: 'Event' },
            { key: 'summary', label: 'Summary' },
            { key: 'createdAt', label: 'Date' }
          ],
          rows: entries,
          emptyOptions: {
            icon: '📋',
            title: 'No Activity Logged Yet',
            description: 'Course updates, consultation completions, and withdrawal requests appear here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHExpertActivityLogView = ExpertActivityLogView;
})(window);
