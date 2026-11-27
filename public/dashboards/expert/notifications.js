/**
 * ExpertHub Expert Notifications Feed (public/dashboards/expert/notifications.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const ExpertNotificationsView = {
    render(container, notifications = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const items = Array.isArray(notifications) ? notifications : [];
      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Expert Alerts & Notifications</h2>
          <div id="eh-expert-notif-list" style="display:flex;flex-direction:column;gap:10px;"></div>
        </div>
      `;

      const listEl = target.querySelector('#eh-expert-notif-list');
      if (items.length === 0 && global.EHEmptyState) {
        global.EHEmptyState.mount(listEl, {
          icon: '📬',
          title: 'No New Alerts',
          description: 'New booking requests, student questions, and payout updates will show up here.'
        });
        return;
      }

      listEl.innerHTML = items
        .map(
          (n) => `
          <div style="padding:14px 16px;border-radius:10px;border:1px solid #e2e8f0;background:${n.read_at ? '#fff' : '#f0fdf4'};">
            <div style="font-weight:600;font-size:14.5px;">${esc(n.title || 'Alert')}</div>
            <div style="font-size:13.5px;color:#475569;margin-top:4px;">${esc(n.body || '')}</div>
          </div>`
        )
        .join('');
    }
  };

  global.EHExpertNotificationsView = ExpertNotificationsView;
})(window);
