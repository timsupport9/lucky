/**
 * ExpertHub Institution Seat Licenses & Billing (public/js/dashboards/institution/billing.js)
 */
(function (global) {
  'use strict';

  const InstitutionBillingView = {
    render(container, billing = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const seatsUsed = billing.seatsUsed || 0;
      const seatsTotal = billing.seatsTotal || 0;
      const pct = seatsTotal > 0 ? Math.min(100, Math.round((seatsUsed / seatsTotal) * 100)) : 0;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Seat Licenses & Institutional Billing</h2>
          <div style="border:1px solid #e2e8f0;border-radius:12px;padding:20px;background:#fff;margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:600;margin-bottom:8px;">
              <span>Active Seat Utilization</span>
              <span>${seatsUsed} / ${seatsTotal} seats (${pct}%)</span>
            </div>
            <div style="height:10px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:#1e3a8a;"></div>
            </div>
          </div>
          <div id="eh-inst-invoices-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-inst-invoices-table'), {
          columns: [
            { key: 'invoiceNo', label: 'Invoice #' },
            { key: 'description', label: 'Billing Cycle / PO' },
            { key: 'amount', label: 'Amount' },
            { key: 'status', label: 'Status' },
            { key: 'date', label: 'Date' }
          ],
          rows: billing.invoices || [],
          exportFilename: 'experthub-institution-billing.csv',
          emptyOptions: {
            icon: '🏢',
            title: 'No Billing Records',
            description: 'Corporate seat invoices and purchase order statements will appear here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHInstitutionBillingView = InstitutionBillingView;
})(window);
