/**
 * ExpertHub Learner Activity Log (public/dashboards/user/activity-log.js)
 */
(function (global) {
  'use strict';

  const UserActivityLogView = {
    render(container, logs = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Recent Activity</h2>
          <div id="eh-user-activity-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-user-activity-table'), {
          columns: [
            { key: 'action', label: 'Action' },
            { key: 'detail', label: 'Details' },
            { key: 'createdAt', label: 'Timestamp' }
          ],
          rows: logs,
          emptyOptions: {
            icon: '🕒',
            title: 'No Activity Recorded',
            description: 'Your recent logins, enrollments, and bookings will appear here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHUserActivityLogView = UserActivityLogView;
})(window);
