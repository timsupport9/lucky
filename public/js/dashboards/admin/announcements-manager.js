/**
 * ExpertHub Admin Announcements Manager (public/js/dashboards/admin/announcements-manager.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const AdminAnnouncementsManager = {
    render(container, announcements = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(announcements) ? announcements.slice() : [];

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:820px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Platform Announcements & Banners</h2>
            <form id="eh-create-announcement-form" style="display:flex;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <input type="text" name="title" placeholder="Announcement title" required
                style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <select name="audience" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;">
                <option value="all">All Roles</option>
                <option value="user">Learners</option>
                <option value="expert">Experts</option>
                <option value="institution">Institutions</option>
              </select>
              <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Publish Banner
              </button>
            </form>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${list
                .map(
                  (a, idx) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;">
                    <div>
                      <div style="font-weight:600;font-size:14px;">${esc(a.title)}</div>
                      <div style="font-size:12px;color:#64748b;">Audience: ${esc(a.audience || 'all')} • Status: ${a.active !== false ? 'Active' : 'Paused'}</div>
                    </div>
                    <button type="button" data-toggle-idx="${idx}" style="padding:5px 10px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12px;">
                      ${a.active !== false ? 'Pause' : 'Activate'}
                    </button>
                  </div>`
                )
                .join('') || '<div style="color:#64748b;font-size:13.5px;">No announcements published.</div>'}
            </div>
          </div>
        `;

        target.querySelector('#eh-create-announcement-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          list.unshift({
            id: `ann_${Date.now()}`,
            title: String(fd.get('title') || '').trim(),
            audience: fd.get('audience'),
            active: true
          });
          draw();
          if (global.EHToast) global.EHToast.success('Announcement published');
        });

        target.querySelectorAll('[data-toggle-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const item = list[Number(btn.dataset.toggleIdx)];
            if (item) {
              item.active = item.active === false ? true : false;
              draw();
            }
          });
        });
      };

      draw();
    }
  };

  global.EHAdminAnnouncementsManager = AdminAnnouncementsManager;
})(window);
