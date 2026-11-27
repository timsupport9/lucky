/**
 * ExpertHub Weekly Study Planner (public/dashboards/user/study-planner.js)
 */
(function (global) {
  'use strict';

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const StudyPlannerView = {
    render(container, blocks = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const items = Array.isArray(blocks) ? blocks.slice() : [];

      const draw = () => {
        const dayCols = DAYS.map((day) => {
          const dayBlocks = items.filter((b) => (b.day || 'Mon') === day);
          const cards = dayBlocks
            .map(
              (b) => `
              <div style="padding:8px 10px;border-radius:8px;background:#eff6ff;border-left:3px solid #2563eb;font-size:12.5px;">
                <div style="font-weight:600;color:#0f172a;">${esc(b.title)}</div>
                <div style="color:#475569;margin-top:2px;">${esc(b.time || '18:00')} • ${esc(b.durationMinutes || 45)}m</div>
              </div>`
            )
            .join('');
          return `
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#fff;min-height:140px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-weight:700;font-size:13px;color:#1e3a8a;border-bottom:1px solid #f1f5f9;padding-bottom:6px;">${day}</div>
              ${cards || '<div style="font-size:12px;color:#94a3b8;">No study blocks</div>'}
            </div>`;
        }).join('');

        target.innerHTML = `
          <div class="eh-dash-section">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:10px;">
              <h2 style="margin:0;font-size:20px;">Weekly Study Planner</h2>
              <form id="eh-add-study-block" style="display:flex;gap:8px;flex-wrap:wrap;">
                <select name="day" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;">
                  ${DAYS.map((d) => `<option value="${d}">${d}</option>`).join('')}
                </select>
                <input type="text" name="title" placeholder="Study topic or lesson..." required
                  style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
                <input type="number" name="durationMinutes" value="45" min="10" max="240"
                  style="width:76px;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
                <button type="submit" style="padding:7px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                  + Add Block
                </button>
              </form>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;">
              ${dayCols}
            </div>
          </div>
        `;

        target.querySelector('#eh-add-study-block').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          items.push({
            id: `blk_${Date.now()}`,
            day: fd.get('day'),
            title: String(fd.get('title') || '').trim(),
            durationMinutes: Number(fd.get('durationMinutes') || 45),
            time: '18:00'
          });
          draw();
          if (global.EHToast) global.EHToast.success('Study block scheduled');
        });
      };

      draw();
    }
  };

  global.EHStudyPlannerView = StudyPlannerView;
})(window);
