/**
 * ExpertHub Expert Private Client Notes (public/dashboards/expert/client-notes.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const ExpertClientNotesView = {
    render(container, clientName = 'Client', notes = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(notes) ? notes.slice() : [];

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:740px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Session Notes — ${esc(clientName)}</h2>
            <form id="eh-client-note-form" style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
              <textarea name="body" rows="3" placeholder="Record session takeaways or follow-up actions..." required
                style="padding:10px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:13.5px;"></textarea>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" style="padding:8px 16px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                  Add Note
                </button>
              </div>
            </form>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${list
                .map(
                  (n) => `
                  <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;">
                    <div style="font-size:12px;color:#64748b;margin-bottom:4px;">${esc(n.createdAt || 'Just now')}</div>
                    <div style="font-size:13.5px;color:#0f172a;">${esc(n.body)}</div>
                  </div>`
                )
                .join('') || '<div style="color:#64748b;font-size:13.5px;">No notes recorded for this client yet.</div>'}
            </div>
          </div>
        `;

        target.querySelector('#eh-client-note-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          list.unshift({
            body: String(fd.get('body') || '').trim(),
            createdAt: new Date().toLocaleString()
          });
          draw();
          if (global.EHToast) global.EHToast.success('Client note saved');
        });
      };

      draw();
    }
  };

  global.EHExpertClientNotesView = ExpertClientNotesView;
})(window);
