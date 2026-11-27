/**
 * ExpertHub Expert Invoices & Payout Statements (public/dashboards/expert/invoices.js)
 */
(function (global) {
  'use strict';

  const ExpertInvoicesView = {
    render(container, statements = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2 style="margin:0;font-size:20px;">Client Invoices & Payout Statements</h2>
            <button type="button" onclick="window.print()" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:13px;font-weight:600;">
              Print Statement
            </button>
          </div>
          <div id="eh-expert-invoices-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-expert-invoices-table'), {
          columns: [
            { key: 'reference', label: 'Reference' },
            { key: 'clientOrBatch', label: 'Client / Payout Batch' },
            { key: 'grossFormatted', label: 'Gross' },
            { key: 'netFormatted', label: 'Net' },
            { key: 'status', label: 'Status' }
          ],
          rows: statements,
          exportFilename: 'experthub-expert-statements.csv',
          emptyOptions: {
            icon: '📄',
            title: 'No Statements Yet',
            description: 'Completed consultations, course sales, and payout statements will appear here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHExpertInvoicesView = ExpertInvoicesView;
})(window);
