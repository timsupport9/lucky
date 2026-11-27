/**
 * ExpertHub Multi-Tenant Custom Domain & DNS Verification Widget
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHCustomDomainManager = {
    render(container, { institutionId = 'inst_default' } = {}) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Custom Domain &amp; TLS Verification (${esc(institutionId)})</h3>
          <input id="eh-dom-host" type="text" placeholder="academy.institution.ac.ke" style="width:55%;" />
          <button id="eh-dom-reg" class="eh-btn eh-btn-primary">Register Domain</button>
          <div id="eh-dom-info" style="margin-top:0.75rem;"></div>
        </div>
      `;

      container.querySelector('#eh-dom-reg').addEventListener('click', async () => {
        const hostname = container.querySelector('#eh-dom-host').value.trim();
        if (!hostname) return;
        const res = await fetch('/api/custom-domains', {
          method: 'POST',
          headers,
          body: JSON.stringify({ institutionId, hostname })
        });
        const data = await res.json();
        const info = container.querySelector('#eh-dom-info');
        if (data.ok && data.domain) {
          info.innerHTML = `
            <p>Host: <strong>${esc(data.domain.hostname)}</strong></p>
            <p>CNAME Target: <code>${esc(data.domain.cnameTarget)}</code></p>
            <p>TXT Record (<code>${esc(data.domain.txtRecordName)}</code>): <code>${esc(data.domain.verificationToken)}</code></p>
          `;
        } else {
          info.textContent = (data.error && data.error.message) || 'Registration failed';
        }
      });
    }
  };

  global.EHCustomDomainManager = EHCustomDomainManager;
})(window);
