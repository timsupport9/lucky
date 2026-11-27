/**
 * ExpertHub Expert Payout Methods Manager (public/dashboards/expert/payout-methods.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function maskAccount(acc) {
    const s = String(acc || '');
    if (s.length <= 4) return s;
    return '•••• ' + s.slice(-4);
  }

  const ExpertPayoutMethodsView = {
    render(container, methods = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(methods) ? methods.slice() : [];

      const draw = () => {
        const rowsHtml = list
          .map(
            (m, idx) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;gap:12px;flex-wrap:wrap;">
              <div>
                <div style="font-weight:700;font-size:14.5px;">
                  ${esc(String(m.provider || 'Account').toUpperCase())} — ${esc(maskAccount(m.account))}
                  ${m.isPrimary ? '<span style="margin-left:8px;background:#dcfce7;color:#166534;padding:2px 8px;border-radius:999px;font-size:11px;">PRIMARY</span>' : ''}
                </div>
                <div style="font-size:12.5px;color:#64748b;margin-top:2px;">Holder: ${esc(m.holderName || 'Verified Expert')}</div>
              </div>
              <div style="display:flex;gap:8px;">
                ${!m.isPrimary ? `<button type="button" data-primary-idx="${idx}" style="padding:6px 10px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:12px;font-weight:600;">Set Primary</button>` : ''}
                <button type="button" data-del-idx="${idx}" style="padding:6px 10px;border-radius:6px;border:none;background:#fee2e2;color:#991b1b;cursor:pointer;font-size:12px;font-weight:600;">Remove</button>
              </div>
            </div>`
          )
          .join('');

        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:740px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Payout Destinations</h2>
            <form id="eh-add-payout-method" style="display:flex;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <select name="provider" style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;">
                <option value="mpesa">M-Pesa</option>
                <option value="bank">Bank / IBAN</option>
                <option value="stripe">Stripe</option>
              </select>
              <input type="text" name="holderName" placeholder="Account holder name" required
                style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <input type="text" name="account" placeholder="Phone or account number" required
                style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
              <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#0f766e;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Add Method
              </button>
            </form>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${rowsHtml || '<div style="padding:16px;color:#64748b;font-size:13.5px;">No payout accounts configured yet.</div>'}
            </div>
          </div>
        `;

        target.querySelector('#eh-add-payout-method').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          list.push({
            provider: fd.get('provider'),
            holderName: String(fd.get('holderName') || '').trim(),
            account: String(fd.get('account') || '').trim(),
            isPrimary: list.length === 0
          });
          draw();
          if (global.EHToast) global.EHToast.success('Payout method added');
        });

        target.querySelectorAll('[data-primary-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.primaryIdx);
            list.forEach((m, i) => { m.isPrimary = i === idx; });
            draw();
          });
        });

        target.querySelectorAll('[data-del-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            list.splice(Number(btn.dataset.delIdx), 1);
            draw();
          });
        });
      };

      draw();
    }
  };

  global.EHExpertPayoutMethodsView = ExpertPayoutMethodsView;
})(window);
