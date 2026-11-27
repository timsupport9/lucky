/**
 * ExpertHub Admin Moderation & Content Safety Queue (public/js/dashboards/admin/moderation-queue.js)
 */
(function (global) {
  'use strict';

  const AdminModerationQueueView = {
    render(container, flags = [], onResolve = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Moderation &amp; Trust Queue</h2>
          <div id="eh-admin-moderation-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-admin-moderation-table'), {
          columns: [
            { key: 'targetType', label: 'Target Type' },
            { key: 'targetId', label: 'Target ID' },
            { key: 'reason', label: 'Reason' },
            { key: 'status', label: 'Status' },
            {
              key: 'id',
              label: 'Action',
              sortable: false,
              render: (_v, row) => `
                <button type="button" data-mod-id="${row.id}" data-mod-decision="action_taken"
                  style="padding:4px 8px;border-radius:6px;border:none;background:#dc2626;color:#fff;cursor:pointer;font-size:12px;margin-right:4px;">Take Action</button>
                <button type="button" data-mod-id="${row.id}" data-mod-decision="dismissed"
                  style="padding:4px 8px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12px;">Dismiss</button>
              `
            }
          ],
          rows: flags,
          exportFilename: 'experthub-moderation-queue.csv',
          emptyOptions: {
            icon: '⚖️',
            title: 'Moderation Queue Clear',
            description: 'Reported items and policy flags will appear here for review.'
          }
        });
        dt.render();
      }

      target.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-mod-id]');
        if (!btn) return;
        if (typeof onResolve === 'function') {
          onResolve(btn.dataset.modId, btn.dataset.modDecision);
        }
      });
    }
  };

  global.EHAdminModerationQueueView = AdminModerationQueueView;
})(window);
