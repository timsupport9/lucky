/**
 * ExpertHub Admin Webhook Quarantine & Replay/Discard Console
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHAdminWebhookQuarantineView = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const res = await fetch('/api/webhook-quarantine', { headers });
      const data = await res.json();
      const entries = data.entries || [];

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Webhook Quarantine Queue (${entries.length})</h3>
          <ul>
            ${
              entries
                .map(
                  (e) => `
                <li style="margin-bottom:0.5rem;">
                  <code>${esc(e.id)}</code> — <strong>${esc(e.provider)}</strong> (${esc(e.reason)}) · Status: <strong>${esc(e.status)}</strong>
                  ${
                    e.status === 'quarantined'
                      ? `<button data-wh-act="replay" data-wh-id="${esc(e.id)}" class="eh-btn eh-btn-sm">Replay</button>
                         <button data-wh-act="discard" data-wh-id="${esc(e.id)}" class="eh-btn eh-btn-sm">Discard</button>`
                      : ''
                  }
                </li>`
                )
                .join('') || '<li>No quarantined webhook events.</li>'
            }
          </ul>
        </div>
      `;

      container.querySelectorAll('[data-wh-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-wh-id');
          const action = btn.getAttribute('data-wh-act');
          await fetch(`/api/webhook-quarantine/${encodeURIComponent(id)}/resolve`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ action })
          });
          this.render(container);
        });
      });
    }
  };

  global.EHAdminWebhookQuarantineView = EHAdminWebhookQuarantineView;
})(window);
