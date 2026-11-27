/**
 * ExpertHub Multi-Gateway Checkout & Live Tax Breakdown Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHGatewayCheckout = {
    async previewTax(amount, jurisdiction = 'KE') {
      const res = await fetch('/api/payment-gateways/tax-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: Number(amount), jurisdiction })
      });
      return res.json();
    },

    async render(container, { amount = 5000, currency = 'KES', description = 'Consultation Booking' } = {}) {
      if (!container) return;
      const preview = await this.previewTax(amount, 'KE');
      const b = preview.breakdown || { subtotal: amount, taxAmount: 0, totalAmount: amount, taxLabel: 'VAT' };

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Checkout: ${esc(description)}</h3>
          <div style="margin-bottom:0.75rem;">
            <label>Tax Jurisdiction:
              <select id="eh-gw-jur">
                <option value="KE" selected>Kenya (KE - 16% VAT)</option>
                <option value="UG">Uganda (UG - 18% VAT)</option>
                <option value="TZ">Tanzania (TZ - 18% VAT)</option>
                <option value="NG">Nigeria (NG - 7.5% VAT)</option>
                <option value="GB">United Kingdom (GB - 20% VAT)</option>
                <option value="US">United States (US - 0%)</option>
              </select>
            </label>
          </div>
          <div id="eh-gw-tax-summary" style="background:#f8fafc;padding:0.75rem;border-radius:8px;margin-bottom:0.75rem;">
            <div>Subtotal: <strong>${esc(currency)} ${b.subtotal.toFixed(2)}</strong></div>
            <div>${esc(b.taxLabel)}: <strong>${esc(currency)} ${b.taxAmount.toFixed(2)}</strong></div>
            <div>Total Payable: <strong>${esc(currency)} ${b.totalAmount.toFixed(2)}</strong></div>
          </div>
          <div style="margin-bottom:0.75rem;">
            <label>Payment Gateway:
              <select id="eh-gw-provider">
                <option value="mpesa">M-Pesa STK Push</option>
                <option value="stripe">Stripe Card</option>
                <option value="paystack">Paystack</option>
                <option value="flutterwave">Flutterwave</option>
                <option value="wallet">ExpertHub Wallet</option>
              </select>
            </label>
          </div>
          <div id="eh-gw-phone-row" style="margin-bottom:0.75rem;">
            <label>M-Pesa Phone: <input id="eh-gw-phone" type="text" placeholder="254712345678" /></label>
          </div>
          <button id="eh-gw-pay-btn" class="eh-btn eh-btn-primary">Pay Now</button>
          <div id="eh-gw-status" style="margin-top:0.75rem;"></div>
        </div>
      `;

      const jurSel = container.querySelector('#eh-gw-jur');
      const provSel = container.querySelector('#eh-gw-provider');
      const phoneRow = container.querySelector('#eh-gw-phone-row');

      jurSel.addEventListener('change', async () => {
        const nextPrev = await this.previewTax(amount, jurSel.value);
        const nb = nextPrev.breakdown;
        container.querySelector('#eh-gw-tax-summary').innerHTML = `
          <div>Subtotal: <strong>${esc(currency)} ${nb.subtotal.toFixed(2)}</strong></div>
          <div>${esc(nb.taxLabel)}: <strong>${esc(currency)} ${nb.taxAmount.toFixed(2)}</strong></div>
          <div>Total Payable: <strong>${esc(currency)} ${nb.totalAmount.toFixed(2)}</strong></div>
        `;
      });

      provSel.addEventListener('change', () => {
        phoneRow.style.display = provSel.value === 'mpesa' ? 'block' : 'none';
      });

      container.querySelector('#eh-gw-pay-btn').addEventListener('click', async () => {
        const token = localStorage.getItem('eh_token') || '';
        const res = await fetch('/api/payment-gateways/charge', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            provider: provSel.value,
            amount,
            currency,
            jurisdiction: jurSel.value,
            description,
            phoneNumber: container.querySelector('#eh-gw-phone').value
          })
        });
        const data = await res.json();
        const statusEl = container.querySelector('#eh-gw-status');
        if (data.ok) {
          statusEl.innerHTML = `<span style="color:#15803d;">Initiated (${esc(data.transaction.providerRef)}) — Status: ${esc(data.transaction.status)}</span>`;
        } else {
          statusEl.innerHTML = `<span style="color:#b91c1c;">${esc((data.error && data.error.message) || 'Payment error')}</span>`;
        }
      });
    }
  };

  global.EHGatewayCheckout = EHGatewayCheckout;
})(window);
