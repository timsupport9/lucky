/**
 * ExpertHub Learner Notifications Inbox (public/dashboards/user/notifications.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserNotificationsView = {
    async render(container, items = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      let list = Array.isArray(items) ? items.slice() : [];
      if (list.length === 0) {
        try {
          const token = localStorage.getItem('eh_token') || sessionStorage.getItem('eh_token');
          const res = await fetch('/api/notifications', {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          });
          if (res.ok) {
            const data = await res.json();
            list = data.items || [];
          }
        } catch (_) {}
      }

      target.innerHTML = `
        <div class="eh-dash-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:10px;flex-wrap:wrap;">
            <h2 style="margin:0;font-size:20px;">Notifications</h2>
            <button type="button" id="eh-user-mark-all-read" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:13px;font-weight:600;">
              Mark All Read
            </button>
          </div>
          <div id="eh-user-notif-list" style="display:flex;flex-direction:column;gap:10px;"></div>
        </div>
      `;

      const listEl = target.querySelector('#eh-user-notif-list');
      if (list.length === 0 && global.EHEmptyState) {
        global.EHEmptyState.mount(listEl, {
          icon: '🔔',
          title: 'All Caught Up',
          description: 'You have no notifications right now.'
        });
      } else {
        listEl.innerHTML = list
          .map(
            (n) => `
            <div data-notif-id="${esc(n.id)}" style="
              padding:14px 16px;border-radius:10px;border:1px solid #e2e8f0;
              background:${n.read_at ? '#fff' : '#eff6ff'};
              display:flex;justify-content:space-between;align-items:flex-start;gap:12px;
            ">
              <div>
                <div style="font-weight:600;font-size:14.5px;">${esc(n.title || 'Notification')}</div>
                <div style="font-size:13.5px;color:#475569;margin-top:3px;">${esc(n.body || '')}</div>
              </div>
              <button type="button" class="eh-notif-read-btn" data-id="${esc(n.id)}"
                style="padding:5px 10px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12px;">
                ${n.read_at ? 'Read' : 'Mark Read'}
              </button>
            </div>`
          )
          .join('');
      }

      target.querySelector('#eh-user-mark-all-read').addEventListener('click', async () => {
        list.forEach((n) => { n.read_at = new Date().toISOString(); });
        this.render(target, list);
        if (global.EHToast) global.EHToast.success('All notifications marked as read');
      });
    }
  };

  global.EHUserNotificationsView = UserNotificationsView;
})(window);
