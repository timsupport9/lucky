/**
 * ExpertHub Learner Study Groups & Peer Discussions View (public/dashboards/user/study-groups.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserStudyGroupsView = {
    render(container, groups = [], onJoin = null, onCreate = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(groups) ? groups.slice() : [];

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:840px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Peer Study Groups</h2>
            <form id="eh-create-group-form" style="display:flex;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <input type="text" name="title" placeholder="Group name" required
                style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <input type="text" name="topic" placeholder="Topic / focus area"
                style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Create Group
              </button>
            </form>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;">
              ${
                list.length > 0
                  ? list
                      .map(
                        (g) => `
                        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#fff;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                          <div>
                            <div style="font-weight:700;font-size:15px;color:#0f172a;">${esc(g.title)}</div>
                            <div style="font-size:12.5px;color:#475569;margin-top:4px;">${esc(g.topic || 'Study Circle')}</div>
                            <div style="font-size:12px;color:#64748b;margin-top:6px;">${Number(g.memberCount || 1)} / ${Number(g.maxMembers || 30)} members</div>
                          </div>
                          <button type="button" data-join-group="${esc(g.id)}"
                            style="align-self:flex-start;padding:6px 12px;border-radius:8px;border:none;background:#0f766e;color:#fff;font-weight:600;cursor:pointer;font-size:12.5px;">
                            Join Group
                          </button>
                        </div>`
                      )
                      .join('')
                  : '<div style="color:#64748b;font-size:13.5px;">No study groups available yet.</div>'
              }
            </div>
          </div>
        `;

        target.querySelector('#eh-create-group-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const title = String(fd.get('title') || '').trim();
          const topic = String(fd.get('topic') || 'General Study').trim();
          const created = typeof onCreate === 'function' ? await onCreate({ title, topic }) : null;
          list.unshift(
            created || {
              id: `sg_${Date.now()}`,
              title,
              topic,
              memberCount: 1,
              maxMembers: 30
            }
          );
          draw();
          if (global.EHToast) global.EHToast.success(`Created study group "${title}"`);
        });

        target.querySelectorAll('[data-join-group]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const gid = btn.dataset.joinGroup;
            if (typeof onJoin === 'function') await onJoin(gid);
            const grp = list.find((item) => item.id === gid);
            if (grp) grp.memberCount = Number(grp.memberCount || 1) + 1;
            draw();
            if (global.EHToast) global.EHToast.success('Joined study group');
          });
        });
      };

      draw();
    }
  };

  global.EHUserStudyGroupsView = UserStudyGroupsView;
})(window);
