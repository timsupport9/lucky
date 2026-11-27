/**
 * ExpertHub Admin Global Audit Logs Viewer (public/js/dashboards/admin/audit-logs.js)
 */
(function (global) {
  'use strict';

  const AdminAuditLogsView = {
    render(container, logs = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Global Governance & Security Audit Logs</h2>
          <div id="eh-admin-audit-filter"></div>
          <div id="eh-admin-audit-table"></div>
        </div>
      `;

      const tableHost = target.querySelector('#eh-admin-audit-table');
      const dt = global.EHDataTable
        ? new global.EHDataTable(tableHost, {
            columns: [
              { key: 'actor', label: 'Actor' },
              { key: 'action', label: 'Action' },
              { key: 'entityType', label: 'Entity' },
              { key: 'entityId', label: 'Target ID' },
              { key: 'ip', label: 'IP Address' },
              { key: 'createdAt', label: 'Timestamp' }
            ],
            rows: logs,
            exportFilename: 'experthub-audit-logs.csv',
            emptyOptions: {
              icon: '🛡️',
              title: 'No Audit Entries Found',
              description: 'Privileged admin, financial, and security actions are recorded here.'
            }
          })
        : null;

      if (global.EHFilterBar && dt) {
        const fb = new global.EHFilterBar(target.querySelector('#eh-admin-audit-filter'), {
          placeholder: 'Filter by actor, action, or entity...',
          filters: [
            {
              key: 'entityType',
              label: 'Entity',
              options: [
                { value: 'user', label: 'User' },
                { value: 'expert', label: 'Expert' },
                { value: 'institution', label: 'Institution' },
                { value: 'payout', label: 'Payout' }
              ]
            }
          ],
          onChange: (criteria) => {
            const q = (criteria.q || '').toLowerCase();
            const filtered = (logs || []).filter((item) => {
              if (criteria.entityType && item.entityType !== criteria.entityType) return false;
              if (!q) return true;
              return Object.values(item).some((v) => String(v || '').toLowerCase().includes(q));
            });
            dt.setData(filtered);
          }
        });
        fb.render();
      }

      if (dt) dt.render();
    }
  };

  global.EHAdminAuditLogsView = AdminAuditLogsView;
})(window);
