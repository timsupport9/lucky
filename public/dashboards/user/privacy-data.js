/**
 * ExpertHub Learner Data Export & Account Privacy Controls (public/dashboards/user/privacy-data.js)
 */
(function (global) {
  'use strict';

  const UserPrivacyDataView = {
    render(container, onRequestExport = null, onRequestDeletion = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:680px;">
          <h2 style="margin:0 0 14px;font-size:20px;">Privacy & Data Rights</h2>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:18px;background:#fff;">
              <h3 style="margin:0 0 6px;font-size:16px;">Export My Account Data</h3>
              <p style="margin:0 0 12px;font-size:13.5px;color:#475569;">
                Download a structured archive of your profile, enrollments, and transaction history.
              </p>
              <button type="button" id="eh-export-my-data-btn" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Request Data Export
              </button>
            </div>
            <div style="border:1px solid #fecaca;border-radius:12px;padding:18px;background:#fef2f2;">
              <h3 style="margin:0 0 6px;font-size:16px;color:#991b1b;">Account Deactivation Request</h3>
              <p style="margin:0 0 12px;font-size:13.5px;color:#7f1d1d;">
                Request closure and anonymization of your account in accordance with platform retention policies.
              </p>
              <button type="button" id="eh-request-deletion-btn" style="padding:8px 14px;border-radius:8px;border:none;background:#dc2626;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Request Account Closure
              </button>
            </div>
          </div>
        </div>
      `;

      target.querySelector('#eh-export-my-data-btn').addEventListener('click', () => {
        if (typeof onRequestExport === 'function') onRequestExport();
        if (global.EHToast) global.EHToast.info('Data export request recorded');
      });

      target.querySelector('#eh-request-deletion-btn').addEventListener('click', async () => {
        const ok = global.EHConfirm
          ? await global.EHConfirm.ask({
              title: 'Request Account Closure',
              message: 'This submits an account closure request for verification.',
              confirmText: 'Submit Request',
              variant: 'danger',
              requirePhrase: 'CLOSE ACCOUNT'
            })
          : window.confirm('Submit account closure request?');
        if (ok) {
          if (typeof onRequestDeletion === 'function') onRequestDeletion();
          if (global.EHToast) global.EHToast.warning('Account closure request submitted');
        }
      });
    }
  };

  global.EHUserPrivacyDataView = UserPrivacyDataView;
})(window);
