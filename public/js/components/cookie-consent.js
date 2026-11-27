/**
 * ExpertHub Privacy & Cookie Consent Banner (components/cookie-consent.js)
 */
(function (global) {
  'use strict';

  const CONSENT_KEY = 'eh_privacy_consent_v1';

  const CookieConsent = {
    getConsent() {
      try {
        const raw = localStorage.getItem(CONSENT_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (_) {
        return null;
      }
    },

    saveConsent(consent) {
      const record = {
        essential: true,
        functional: Boolean(consent.functional),
        analytics: Boolean(consent.analytics),
        updatedAt: new Date().toISOString()
      };
      try {
        localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
      } catch (_) {}
      if (global.EHTelemetry) {
        global.EHTelemetry.enabled = record.analytics;
      }
      return record;
    },

    mountIfNeeded() {
      if (this.getConsent()) return;
      if (document.getElementById('eh-cookie-banner')) return;

      const banner = document.createElement('div');
      banner.id = 'eh-cookie-banner';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Privacy and cookie consent');
      banner.style.cssText = `
        position:fixed;bottom:16px;left:16px;right:16px;max-width:720px;margin:0 auto;
        z-index:9980;background:#0f172a;color:#f8fafc;border-radius:12px;
        padding:16px 20px;box-shadow:0 18px 36px rgba(0,0,0,0.3);
        display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;
      `;

      banner.innerHTML = `
        <div style="font-size:13.5px;line-height:1.5;flex:1;min-width:240px;">
          We use essential storage for sign-in and optional analytics to improve ExpertHub.
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" id="eh-consent-essential" style="padding:8px 12px;border-radius:8px;border:1px solid #475569;background:transparent;color:#f8fafc;cursor:pointer;font-size:12.5px;">
            Essential Only
          </button>
          <button type="button" id="eh-consent-all" style="padding:8px 14px;border-radius:8px;border:none;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;font-size:12.5px;">
            Accept All
          </button>
        </div>
      `;

      document.body.appendChild(banner);

      banner.querySelector('#eh-consent-essential').addEventListener('click', () => {
        this.saveConsent({ functional: true, analytics: false });
        banner.remove();
      });

      banner.querySelector('#eh-consent-all').addEventListener('click', () => {
        this.saveConsent({ functional: true, analytics: true });
        banner.remove();
      });
    }
  };

  global.EHCookieConsent = CookieConsent;
})(window);
