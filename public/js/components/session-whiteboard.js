/**
 * ExpertHub Interactive Session Whiteboard & Shared Notes Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHSessionWhiteboard = {
    async render(container, { roomId } = {}) {
      if (!container || !roomId) return;
      const token = localStorage.getItem('eh_token') || '';
      const res = await fetch(`/api/live-rooms/${encodeURIComponent(roomId)}/whiteboard`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      const wb = data.whiteboard || { revision: 1, elements: [], sharedNotes: '' };

      container.innerHTML = `
        <div class="eh-card" style="padding:1rem;border:1px solid #cbd5e1;border-radius:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h4 style="margin:0;">Collaborative Session Board (Rev ${wb.revision})</h4>
            <button id="eh-wb-save" class="eh-btn eh-btn-primary">Sync Notes &amp; Pin</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:0.75rem;">
            <div>
              <label style="font-weight:600;">Shared Markdown Notes</label>
              <textarea id="eh-wb-notes" rows="8" style="width:100%;margin-top:0.35rem;">${esc(wb.sharedNotes)}</textarea>
            </div>
            <div>
              <label style="font-weight:600;">Pinned Board Items (${wb.elements.length})</label>
              <ul id="eh-wb-items" style="max-height:150px;overflow:auto;">
                ${wb.elements.map((el) => `<li>${esc(el.label || el.text || el.type || 'Item')}</li>`).join('') || '<li>No board items yet</li>'}
              </ul>
              <input id="eh-wb-new-pin" type="text" placeholder="Add diagram label or key takeaway..." style="width:70%;" />
              <button id="eh-wb-add-pin" class="eh-btn eh-btn-secondary">Add</button>
            </div>
          </div>
        </div>
      `;

      container.querySelector('#eh-wb-add-pin').addEventListener('click', async () => {
        const label = container.querySelector('#eh-wb-new-pin').value.trim();
        if (!label) return;
        await fetch(`/api/live-rooms/${encodeURIComponent(roomId)}/whiteboard`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ appendElement: { type: 'pin', label } })
        });
        this.render(container, { roomId });
      });

      container.querySelector('#eh-wb-save').addEventListener('click', async () => {
        const sharedNotes = container.querySelector('#eh-wb-notes').value;
        await fetch(`/api/live-rooms/${encodeURIComponent(roomId)}/whiteboard`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({ sharedNotes })
        });
        this.render(container, { roomId });
      });
    }
  };

  global.EHSessionWhiteboard = EHSessionWhiteboard;
})(window);
