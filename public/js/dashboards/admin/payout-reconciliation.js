/**
 * ExpertHub Admin Payout Reconciliation & Variance Console
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHAdminPayoutReconciliationView = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const res = await fetch('/api/payout-reconciliation/runs', { headers });
      const data = await res.json();
      const runs = data.runs || [];

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Payout Batch Reconciliation</h3>
          <button id="eh-recon-sample" class="eh-btn eh-btn-primary">Run Sample Reconciliation Batch</button>
          <ul style="margin-top:1rem;">
            ${
              runs
                .map(
                  (r) =>
                    `<li><code>${esc(r.id)}</code> — Status: <strong>${esc(r.status)}</strong> | Expected: ${esc(r.currency)} ${esc(r.expectedTotal)} | Settled: ${esc(r.settledTotal)} | Variance: ${esc(r.varianceAmount)}</li>`
                )
                .join('') || '<li>No reconciliation runs recorded yet.</li>'
            }
          </ul>
        </div>
      `;

      container.querySelector('#eh-recon-sample').addEventListener('click', async () => {
        await fetch('/api/payout-reconciliation/reconcile', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            currency: 'KES',
            entries: [
              { payoutId: 'po_101', expectedAmount: 5000, settledAmount: 5000 },
              { payoutId: 'po_102', expectedAmount: 7500, settledAmount: 7500 }
            ]
          })
        });
        this.render(container);
      });
    }
  };

  global.EHAdminPayoutReconciliationView = EHAdminPayoutReconciliationView;
})(window);
