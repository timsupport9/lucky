/**
 * ExpertHub Pricing & Plans Page (public/js/public/pages/pricing.js)
 * Displays learner, expert, and institutional plan tiers with interactive billing toggle.
 */
(function (global) {
  'use strict';

  const TIERS = [
    {
      name: 'Learner Starter',
      monthlyPrice: 0,
      annualPrice: 0,
      badge: 'Free',
      features: ['Browse public catalog', 'Pay-as-you-go consultations', 'Personal learning notes & wallet']
    },
    {
      name: 'Expert Pro',
      monthlyPrice: 2500,
      annualPrice: 24000,
      badge: 'Popular',
      features: ['Unlimited course builder & hosting', 'Smart calendar & buffer rules', 'Lower platform commission & priority payouts']
    },
    {
      name: 'Institution Enterprise',
      monthlyPrice: 15000,
      annualPrice: 150000,
      badge: 'Custom Seats',
      features: ['Bulk cohort & trainee management', 'Proctoring & compliance audit exports', 'Dedicated onboarding & invoicing']
    }
  ];

  const PricingPage = {
    render(container, currency = 'KES') {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      let annual = false;

      const fmt = (amount) => {
        if (global.EHi18n && typeof global.EHi18n.formatCurrency === 'function') {
          return global.EHi18n.formatCurrency(amount, currency);
        }
        return `${currency} ${Number(amount).toLocaleString()}`;
      };

      const draw = () => {
        const cardsHtml = TIERS.map((tier) => {
          const price = annual ? tier.annualPrice : tier.monthlyPrice;
          const period = annual ? '/ year' : '/ month';
          return `
            <div style="border:1px solid #e2e8f0;border-radius:14px;padding:24px;background:#fff;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                  <h3 style="margin:0;font-size:19px;">${tier.name}</h3>
                  <span style="background:#eff6ff;color:#1d4ed8;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;">${tier.badge}</span>
                </div>
                <div style="font-size:28px;font-weight:700;margin:12px 0;">
                  ${price === 0 ? 'Free' : `${fmt(price)} <span style="font-size:13px;font-weight:400;color:#64748b;">${period}</span>`}
                </div>
                <ul style="list-style:none;padding:0;margin:16px 0 24px;display:flex;flex-direction:column;gap:8px;font-size:14px;color:#334155;">
                  ${tier.features.map((f) => `<li>✓ ${f}</li>`).join('')}
                </ul>
              </div>
              <button type="button" data-plan="${tier.name}" class="eh-select-plan-btn"
                style="width:100%;padding:10px 16px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;">
                Choose ${tier.name}
              </button>
            </div>`;
        }).join('');

        target.innerHTML = `
          <section class="eh-page eh-pricing-page" style="max-width:1040px;margin:36px auto;padding:24px;">
            <div style="text-align:center;margin-bottom:24px;">
              <h1 style="margin:0 0 8px;font-size:30px;">Simple, Transparent Pricing</h1>
              <p style="margin:0 0 16px;color:#64748b;">Switch between monthly and annual billing</p>
              <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;font-size:14px;">
                <input type="checkbox" id="eh-billing-toggle" ${annual ? 'checked' : ''} />
                <span>Annual Billing (Save up to 20%)</span>
              </label>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
              ${cardsHtml}
            </div>
          </section>
        `;

        target.querySelector('#eh-billing-toggle').addEventListener('change', (e) => {
          annual = e.target.checked;
          draw();
        });

        target.querySelectorAll('.eh-select-plan-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (global.EHToast) {
              global.EHToast.info(`Selected plan: ${btn.dataset.plan} (${annual ? 'Annual' : 'Monthly'})`);
            }
          });
        });
      };

      draw();
    }
  };

  global.EHPricingPage = PricingPage;
})(window);
