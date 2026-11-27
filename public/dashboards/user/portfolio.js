/**
 * ExpertHub Learner Portfolio & Artifacts View (public/dashboards/user/portfolio.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserPortfolioView = {
    render(container, items = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(items) ? items.slice() : [];

      const draw = () => {
        const cards = list
          .map(
            (item, idx) => `
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#fff;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div style="font-weight:700;font-size:15px;color:#0f172a;">${esc(item.title)}</div>
                <button type="button" data-del-prt="${idx}" style="border:none;background:#fee2e2;color:#991b1b;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:11.5px;">Remove</button>
              </div>
              ${item.summary ? `<div style="font-size:13px;color:#475569;">${esc(item.summary)}</div>` : ''}
              ${item.artifactUrl ? `<a href="${esc(item.artifactUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12.5px;color:#1e3a8a;font-weight:600;">View Artifact ↗</a>` : ''}
            </div>`
          )
          .join('');

        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:820px;">
            <h2 style="margin:0 0 14px;font-size:20px;">My Learning Portfolio</h2>
            <form id="eh-add-portfolio-form" style="display:flex;flex-direction:column;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <input type="text" name="title" placeholder="Project or capstone title" required
                  style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
                <input type="url" name="artifactUrl" placeholder="https://... (optional link)"
                  style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              </div>
              <input type="text" name="summary" placeholder="Short summary of outcomes & skills applied"
                style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                  + Add Portfolio Item
                </button>
              </div>
            </form>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
              ${cards || '<div style="color:#64748b;font-size:13.5px;">No portfolio projects added yet.</div>'}
            </div>
          </div>
        `;

        target.querySelector('#eh-add-portfolio-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          list.unshift({
            title: String(fd.get('title') || '').trim(),
            artifactUrl: String(fd.get('artifactUrl') || '').trim() || null,
            summary: String(fd.get('summary') || '').trim()
          });
          draw();
          if (global.EHToast) global.EHToast.success('Portfolio item added');
        });

        target.querySelectorAll('[data-del-prt]').forEach((btn) => {
          btn.addEventListener('click', () => {
            list.splice(Number(btn.dataset.delPrt), 1);
            draw();
          });
        });
      };

      draw();
    }
  };

  global.EHUserPortfolioView = UserPortfolioView;
})(window);
