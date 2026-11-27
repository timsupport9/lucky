/**
 * ExpertHub Active Sessions & Devices Manager (components/session-manager.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const SessionManagerView = {
    render(container, sessions = [], onRevoke = null, onRevokeOthers = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(sessions) ? sessions : [];

      target.innerHTML = `
        <div class="eh-session-manager">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">
            <h3 style="margin:0;font-size:17px;">Active Sessions & Devices</h3>
            <button type="button" id="eh-revoke-others-btn" style="padding:7px 12px;border-radius:8px;border:1px solid #fca5a5;background:#fef2f2;color:#991b1b;cursor:pointer;font-size:12.5px;font-weight:600;">
              Sign Out All Other Sessions
            </button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${list
              .map(
                (s) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;gap:10px;">
                  <div>
                    <div style="font-weight:600;font-size:13.5px;">
                      ${esc(s.device || 'Web Browser')}
                      ${s.current ? '<span style="margin-left:6px;background:#dbeafe;color:#1e40af;padding:2px 8px;border-radius:999px;font-size:11px;">Current</span>' : ''}
                    </div>
                    <div style="font-size:12px;color:#64748b;">IP: ${esc(s.ip || 'N/A')} • Last active: ${esc(s.lastActiveAt || 'Now')}</div>
                  </div>
                  ${!s.current ? `<button type="button" data-revoke-sid="${esc(s.id)}" style="padding:5px 10px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12px;">Revoke</button>` : ''}
                </div>`
              )
              .join('') || '<div style="color:#64748b;font-size:13px;">No active session records available.</div>'}
          </div>
        </div>
      `;

      target.querySelector('#eh-revoke-others-btn').addEventListener('click', () => {
        if (typeof onRevokeOthers === 'function') onRevokeOthers();
      });

      target.querySelectorAll('[data-revoke-sid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof onRevoke === 'function') onRevoke(btn.dataset.revokeSid);
        });
      });
    }
  };

  global.EHSessionManagerView = SessionManagerView;
})(window);
