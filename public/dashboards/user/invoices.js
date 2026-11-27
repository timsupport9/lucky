/**
 * ExpertHub Learner Invoices & Receipts (public/dashboards/user/invoices.js)
 */
(function (global) {
  'use strict';

  const UserInvoicesView = {
    render(container, invoices = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2 style="margin:0;font-size:20px;">Invoices & Receipts</h2>
            <button type="button" onclick="window.print()" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:13px;font-weight:600;">
              Print View
            </button>
          </div>
          <div id="eh-user-invoices-table"></div>
        </div>
      `;

      const tableHost = target.querySelector('#eh-user-invoices-table');
      if (global.EHDataTable) {
        const dt = new global.EHDataTable(tableHost, {
          columns: [
            { key: 'invoiceNumber', label: 'Invoice #' },
            { key: 'itemTitle', label: 'Description' },
            { key: 'amountFormatted', label: 'Amount' },
            { key: 'status', label: 'Status' },
            { key: 'issuedAt', label: 'Date' }
          ],
          rows: invoices,
          exportFilename: 'experthub-learner-invoices.csv',
          emptyOptions: {
            icon: '🧾',
            title: 'No Invoices Yet',
            description: 'Receipts for completed course enrollments and consultation bookings appear here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHUserInvoicesView = UserInvoicesView;
})(window);
