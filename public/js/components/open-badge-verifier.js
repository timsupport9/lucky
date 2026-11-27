/**
 * ExpertHub Verifiable Credential & Open Badge Lookup Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHOpenBadgeVerifier = {
    render(container) {
      if (!container) return;
      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Verify Digital Credential / Open Badge</h3>
          <input id="eh-cred-hash" type="text" placeholder="Paste credential hash or urn:uuid:..." style="width:65%;" />
          <button id="eh-cred-verify-btn" class="eh-btn eh-btn-primary">Verify Signature</button>
          <div id="eh-cred-result" style="margin-top:1rem;"></div>
        </div>
      `;

      container.querySelector('#eh-cred-verify-btn').addEventListener('click', async () => {
        const hash = container.querySelector('#eh-cred-hash').value.trim();
        if (!hash) return;
        const res = await fetch(`/api/verifiable-credentials/verify/${encodeURIComponent(hash)}`);
        const data = await res.json();
        const out = container.querySelector('#eh-cred-result');
        if (data.valid) {
          const subj = data.credential && data.credential.credentialSubject ? data.credential.credentialSubject : {};
          out.innerHTML = `
            <div style="padding:0.75rem;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;">
              <strong>Verified Authentic Credential</strong><br/>
              Recipient: ${esc(subj.name || '')}<br/>
              Achievement: ${esc(subj.achievement ? subj.achievement.name : '')}<br/>
              Issued: ${esc(data.issuedAt)}
            </div>
          `;
        } else {
          out.innerHTML = `
            <div style="padding:0.75rem;background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;">
              <strong>Verification Failed (${esc(data.status)})</strong>: ${esc(data.reason || 'Invalid credential')}
            </div>
          `;
        }
      });
    }
  };

  global.EHOpenBadgeVerifier = EHOpenBadgeVerifier;
})(window);
