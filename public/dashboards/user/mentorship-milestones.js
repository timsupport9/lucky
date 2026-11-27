/**
 * ExpertHub Learner Mentorship Milestones (public/dashboards/user/mentorship-milestones.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const MentorshipMilestonesView = {
    render(container, milestones = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(milestones) ? milestones.slice() : [];
      const doneCount = list.filter((m) => m.completed).length;
      const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section">
            <h2 style="margin:0 0 12px;font-size:20px;">Mentorship Milestones (${pct}%)</h2>
            <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:16px;">
              <div style="height:100%;width:${pct}%;background:#16a34a;"></div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${list
                .map(
                  (m, idx) => `
                  <label style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;cursor:pointer;">
                    <span style="display:flex;align-items:center;gap:10px;">
                      <input type="checkbox" data-ms-idx="${idx}" ${m.completed ? 'checked' : ''} />
                      <span style="font-weight:600;text-decoration:${m.completed ? 'line-through' : 'none'};">${esc(m.title)}</span>
                    </span>
                    <span style="font-size:12px;color:#64748b;">${esc(m.dueDate || '')}</span>
                  </label>`
                )
                .join('') || '<div style="color:#64748b;font-size:13.5px;">No mentorship milestones assigned yet.</div>'}
            </div>
          </div>
        `;

        target.querySelectorAll('input[data-ms-idx]').forEach((cb) => {
          cb.addEventListener('change', (e) => {
            const idx = Number(e.target.dataset.msIdx);
            list[idx].completed = e.target.checked;
            this.render(target, list);
          });
        });
      };

      draw();
    }
  };

  global.EHMentorshipMilestonesView = MentorshipMilestonesView;
})(window);
