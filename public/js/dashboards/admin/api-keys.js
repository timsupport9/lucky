/**
 * ExpertHub Developer API Keys Manager View (public/js/dashboards/admin/api-keys.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const AdminApiKeysView = {
    render(container, keys = [], onCreate = null, onRevoke = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(keys) ? keys.slice() : [];

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:820px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Developer API Keys</h2>
            <form id="eh-create-apikey-form" style="display:flex;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <input type="text" name="name" placeholder="Key label (e.g., LMS Sync)" required
                style="flex:1;min-width:180px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <input type="text" name="scopes" placeholder="Scopes (comma-separated, e.g., read:courses,write:events)"
                style="flex:2;min-width:220px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Generate Key
              </button>
            </form>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${list
                .map(
                  (k) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;gap:12px;">
                    <div>
                      <div style="font-weight:700;font-size:14px;">${esc(k.name)} <span style="font-family:monospace;font-size:12px;color:#475569;">(${esc(k.prefix)}...)</span></div>
                      <div style="font-size:12px;color:#64748b;">Scopes: ${esc((k.scopes || []).join(', ') || 'read:profile')} • Status: ${k.revoked ? 'Revoked' : 'Active'}</div>
                    </div>
                    ${!k.revoked ? `<button type="button" data-revoke-key="${esc(k.id)}" style="padding:6px 10px;border-radius:6px;border:none;background:#fee2e2;color:#991b1b;cursor:pointer;font-size:12px;font-weight:600;">Revoke</button>` : ''}
                  </div>`
                )
                .join('') || '<div style="color:#64748b;font-size:13.5px;">No API keys created yet.</div>'}
            </div>
          </div>
        `;

        target.querySelector('#eh-create-apikey-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const name = String(fd.get('name') || '').trim();
          const scopes = String(fd.get('scopes') || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const created = typeof onCreate === 'function' ? await onCreate({ name, scopes }) : null;
          list.unshift(
            created || {
              id: `key_${Date.now()}`,
              name,
              prefix: 'eh_live_demo',
              scopes: scopes.length ? scopes : ['read:profile'],
              revoked: false
            }
          );
          draw();
          if (global.EHToast) global.EHToast.success('API key generated');
        });

        target.querySelectorAll('[data-revoke-key]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.revokeKey;
            if (typeof onRevoke === 'function') await onRevoke(id);
            const found = list.find((item) => item.id === id);
            if (found) found.revoked = true;
            draw();
            if (global.EHToast) global.EHToast.info('API key revoked');
          });
        });
      };

      draw();
    }
  };

  global.EHAdminApiKeysView = AdminApiKeysView;
})(window);
