/**
 * ExpertHub Institution SSO (OIDC/SAML) & Bulk CSV Onboarding View
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHInstitutionSsoBulkView = {
    async render(container, { institutionId = 'inst_default' } = {}) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Enterprise SSO &amp; Bulk Trainee Import (${esc(institutionId)})</h3>
          <div style="margin-bottom:1rem;">
            <h4>SSO Configuration (OIDC / SAML)</h4>
            <input id="eh-sso-issuer" type="text" placeholder="https://idp.university.ac.ke" style="width:45%;" />
            <select id="eh-sso-proto">
              <option value="oidc">OIDC</option>
              <option value="saml">SAML 2.0</option>
            </select>
            <input id="eh-sso-domains" type="text" placeholder="university.ac.ke" style="width:30%;" />
            <button id="eh-sso-save" class="eh-btn eh-btn-primary">Save SSO</button>
          </div>
          <div>
            <h4>Bulk CSV Onboarding (name,email,role,student_id)</h4>
            <textarea id="eh-bulk-csv" rows="5" style="width:100%;">name,email,role,student_id
Wanjiku Mwangi,wanjiku@university.ac.ke,user,STU-001</textarea>
            <button id="eh-bulk-run" class="eh-btn eh-btn-secondary" style="margin-top:0.5rem;">Import CSV</button>
          </div>
          <div id="eh-sso-bulk-status" style="margin-top:0.75rem;"></div>
        </div>
      `;

      container.querySelector('#eh-sso-save').addEventListener('click', async () => {
        const issuerUrl = container.querySelector('#eh-sso-issuer').value.trim();
        const protocol = container.querySelector('#eh-sso-proto').value;
        const allowedDomains = container.querySelector('#eh-sso-domains').value.split(',').map((s) => s.trim()).filter(Boolean);
        const res = await fetch(`/api/enterprise-onboarding/sso/${encodeURIComponent(institutionId)}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ issuerUrl, protocol, allowedDomains })
        });
        const data = await res.json();
        container.querySelector('#eh-sso-bulk-status').textContent = data.ok
          ? `Saved ${data.ssoConfig.protocol.toUpperCase()} SSO for ${institutionId}`
          : ((data.error && data.error.message) || 'Failed to save SSO');
      });

      container.querySelector('#eh-bulk-run').addEventListener('click', async () => {
        const csvText = container.querySelector('#eh-bulk-csv').value;
        const res = await fetch(`/api/enterprise-onboarding/${encodeURIComponent(institutionId)}/bulk-import`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ csvText })
        });
        const data = await res.json();
        container.querySelector('#eh-sso-bulk-status').textContent = data.ok
          ? `Imported ${data.job.importedCount}/${data.job.totalRows} rows (${data.job.failedCount} errors)`
          : ((data.error && data.error.message) || 'Bulk import failed');
      });
    }
  };

  global.EHInstitutionSsoBulkView = EHInstitutionSsoBulkView;
})(window);
