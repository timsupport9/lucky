/**
 * ExpertHub Institution Scheduled Report Builder & Run Trigger View
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHInstitutionScheduledReportsView = {
    async render(container, { institutionId = 'inst_default' } = {}) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const res = await fetch(`/api/institutional-reports/${encodeURIComponent(institutionId)}/schedules`, {
        headers
      });
      const data = await res.json();
      const schedules = data.schedules || [];

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Scheduled Compliance &amp; Cohort Reports (${esc(institutionId)})</h3>
          <div style="margin-bottom:1rem;">
            <input id="eh-rep-name" type="text" placeholder="Report title (e.g. Weekly Trainee Completion)" style="width:45%;" />
            <select id="eh-rep-cadence">
              <option value="daily">Daily</option>
              <option value="weekly" selected>Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <select id="eh-rep-format">
              <option value="csv" selected>CSV</option>
              <option value="json">JSON</option>
            </select>
            <button id="eh-rep-create" class="eh-btn eh-btn-primary">Create Schedule</button>
          </div>
          <ul>
            ${
              schedules
                .map(
                  (s) => `
                <li style="margin-bottom:0.5rem;">
                  <strong>${esc(s.reportName)}</strong> (${esc(s.cadence)}, ${esc(s.format.toUpperCase())})
                  <button data-run-sched="${esc(s.id)}" class="eh-btn eh-btn-sm">Run Now</button>
                </li>`
                )
                .join('') || '<li>No report schedules configured yet.</li>'
            }
          </ul>
          <div id="eh-rep-output" style="margin-top:0.75rem;"></div>
        </div>
      `;

      container.querySelector('#eh-rep-create').addEventListener('click', async () => {
        const reportName = container.querySelector('#eh-rep-name').value.trim();
        const cadence = container.querySelector('#eh-rep-cadence').value;
        const format = container.querySelector('#eh-rep-format').value;
        if (!reportName) return;
        await fetch(`/api/institutional-reports/${encodeURIComponent(institutionId)}/schedules`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            reportName,
            cadence,
            format,
            dataset: [{ trainee: 'Sample Trainee', completion_pct: 92 }]
          })
        });
        this.render(container, { institutionId });
      });

      container.querySelectorAll('[data-run-sched]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-run-sched');
          const runRes = await fetch(`/api/institutional-reports/schedules/${encodeURIComponent(id)}/run`, {
            method: 'POST',
            headers,
            body: JSON.stringify({})
          });
          const runData = await runRes.json();
          if (runData.ok && runData.delivery) {
            container.querySelector('#eh-rep-output').innerHTML =
              `<pre style="background:#f8fafc;padding:0.75rem;border-radius:8px;overflow:auto;">${esc(runData.delivery.content)}</pre>`;
          }
        });
      });
    }
  };

  global.EHInstitutionScheduledReportsView = EHInstitutionScheduledReportsView;
})(window);
