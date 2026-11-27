/**
 * ExpertHub System Status Page (public/js/public/pages/status.js)
 * Polls /health and /ready to report platform service status and readiness.
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const StatusPage = {
    async fetchStatus() {
      const [healthRes, readyRes] = await Promise.all([
        fetch('/health').then((r) => r.json().catch(() => ({ status: 'error' }))).catch(() => ({ status: 'unreachable' })),
        fetch('/ready').then((r) => r.json().catch(() => ({ status: 'degraded' }))).catch(() => ({ status: 'unreachable' }))
      ]);
      return { health: healthRes, ready: readyRes, checkedAt: new Date().toISOString() };
    },

    async render(container) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <section class="eh-page eh-status-page" style="max-width:780px;margin:36px auto;padding:24px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px;">
            <div>
              <h1 style="margin:0 0 4px;font-size:26px;">System Status</h1>
              <p style="margin:0;color:#64748b;font-size:14px;">Live operational health & readiness diagnostics</p>
            </div>
            <button type="button" id="eh-refresh-status" style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600;">
              Refresh Status
            </button>
          </div>
          <div id="eh-status-body">Checking services...</div>
        </section>
      `;

      const body = target.querySelector('#eh-status-body');
      const load = async () => {
        body.innerHTML = '<div style="padding:16px;border-radius:10px;background:#f8fafc;">Polling /health and /ready...</div>';
        const data = await this.fetchStatus();
        const isReady = data.ready && (data.ready.status === 'ready' || data.ready.status === 'ok');
        const checks = (data.ready && data.ready.checks) || {};

        const rowsHtml = Object.entries(checks)
          .map(([name, val]) => {
            const label = typeof val === 'object' && val !== null ? val.status : String(val);
            const ok = label === 'ok' || label === 'demo_mode';
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #e2e8f0;">
                <span style="font-weight:600;text-transform:capitalize;">${esc(name)}</span>
                <span style="padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${ok ? '#dcfce7' : '#fee2e2'};color:${ok ? '#166534' : '#991b1b'};">
                  ${esc(label)}
                </span>
              </div>`;
          })
          .join('');

        body.innerHTML = `
          <div style="border-radius:12px;padding:16px 20px;margin-bottom:16px;background:${isReady ? '#ecfdf5' : '#fef2f2'};border:1px solid ${isReady ? '#6ee7b7' : '#fca5a5'};color:${isReady ? '#065f46' : '#991b1b'};">
            <strong>${isReady ? '● All Core Systems Operational' : '▲ Degraded Service Detected'}</strong>
            <div style="font-size:12.5px;margin-top:4px;opacity:.85;">Last checked: ${esc(data.checkedAt)}</div>
          </div>
          <div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff;">
            ${rowsHtml || '<div style="padding:16px;">Health endpoint responded: ' + esc(data.health && data.health.status) + '</div>'}
          </div>
        `;
      };

      target.querySelector('#eh-refresh-status').addEventListener('click', load);
      await load();
    }
  };

  global.EHStatusPage = StatusPage;
})(window);
