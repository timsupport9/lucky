/**
 * ExpertHub Expert Practice Settings (public/dashboards/expert/settings.js)
 */
(function (global) {
  'use strict';

  const ExpertSettingsView = {
    render(container, config = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const cfg = Object.assign(
        {
          autoAcceptBookings: false,
          cancellationNoticeHours: 24,
          payoutMethod: 'mpesa',
          payoutAccount: ''
        },
        config
      );

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:640px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Practice & Payout Settings</h2>
          <form id="eh-expert-settings-form" style="display:flex;flex-direction:column;gap:14px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;">
            <label style="display:flex;align-items:center;gap:8px;font-size:14px;">
              <input type="checkbox" name="autoAcceptBookings" ${cfg.autoAcceptBookings ? 'checked' : ''} />
              <span>Automatically confirm bookings within open availability slots</span>
            </label>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Cancellation Notice Window (Hours)</label>
              <input type="number" name="cancellationNoticeHours" min="0" max="168" value="${cfg.cancellationNoticeHours}"
                style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;" />
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Preferred Payout Method</label>
              <select name="payoutMethod" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;">
                <option value="mpesa" ${cfg.payoutMethod === 'mpesa' ? 'selected' : ''}>M-Pesa</option>
                <option value="bank" ${cfg.payoutMethod === 'bank' ? 'selected' : ''}>Bank Transfer</option>
                <option value="stripe" ${cfg.payoutMethod === 'stripe' ? 'selected' : ''}>Stripe Connect</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Payout Account / Phone / IBAN</label>
              <input type="text" name="payoutAccount" value="${cfg.payoutAccount}"
                style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;" />
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:6px;">
              <button type="submit" style="padding:9px 18px;border-radius:8px;border:none;background:#0f766e;color:#fff;font-weight:600;cursor:pointer;">
                Save Practice Settings
              </button>
            </div>
          </form>
        </div>
      `;

      target.querySelector('#eh-expert-settings-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (global.EHToast) global.EHToast.success('Expert practice settings saved');
      });
    }
  };

  global.EHExpertSettingsView = ExpertSettingsView;
})(window);
