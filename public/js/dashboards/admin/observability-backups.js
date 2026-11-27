/**
 * ExpertHub Admin Observability Telemetry & Backup Restore Drill Console
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHAdminObservabilityBackupsView = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const [sumRes, drillsRes] = await Promise.all([
        fetch('/api/observability-ops/summary', { headers }),
        fetch('/api/observability-ops/backups/drills', { headers })
      ]);
      const sumData = await sumRes.json();
      const drillsData = await drillsRes.json();
      const s = sumData.summary || { totalSpans: 0, errorSpans: 0, avgDurationMs: 0, alertCount: 0 };
      const reports = drillsData.reports || [];

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Observability &amp; Backup Restore Verification</h3>
          <div style="display:flex;gap:1.5rem;margin-bottom:1rem;">
            <div>Spans: <strong>${esc(s.totalSpans)}</strong></div>
            <div>5xx Errors: <strong>${esc(s.errorSpans)}</strong></div>
            <div>Avg Latency: <strong>${esc(s.avgDurationMs)} ms</strong></div>
            <div>Alerts: <strong>${esc(s.alertCount)}</strong></div>
          </div>
          <button id="eh-run-backup-drill" class="eh-btn eh-btn-primary">Run Backup Restore Drill</button>
          <h4 style="margin-top:1.25rem;">Recent Drill Reports (${reports.length})</h4>
          <ul>
            ${
              reports
                .map(
                  (r) =>
                    `<li><code>${esc(r.id)}</code> — ${esc(r.status)} (${esc(r.verifiedTablesCount)} tables, checksum <code>${esc(r.checksum.slice(0, 12))}...</code>)</li>`
                )
                .join('') || '<li>No backup drills executed yet.</li>'
            }
          </ul>
        </div>
      `;

      container.querySelector('#eh-run-backup-drill').addEventListener('click', async () => {
        await fetch('/api/observability-ops/backups/drill', {
          method: 'POST',
          headers,
          body: JSON.stringify({ targetScope: 'full_platform' })
        });
        this.render(container);
      });
    }
  };

  global.EHAdminObservabilityBackupsView = EHAdminObservabilityBackupsView;
})(window);
