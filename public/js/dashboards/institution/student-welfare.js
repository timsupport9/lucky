(function () {
  'use strict';

  const MODULE_ID = 'student-welfare';
  const API_ENDPOINT = '/api/institution/student-welfare';

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function fetchModuleData(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const url = qs ? `${API_ENDPOINT}?${qs}` : API_ENDPOINT;
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading ${MODULE_ID}`);
    }
    return res.json();
  }

  async function submitModuleAction(payload) {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} saving ${MODULE_ID}`);
    }
    return res.json();
  }

  function renderRows(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return '<p class="eh-empty-state">No records available yet. Use the form above to create an entry.</p>';
    }
    return `
      <div class="eh-table-responsive">
        <table class="eh-data-table" aria-label="Student Welfare & Pastoral Support">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title / Reference</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item) => `
              <tr>
                <td>${escapeHtml(item.id || '-')}</td>
                <td>${escapeHtml(item.title || item.name || item.reference || '-')}</td>
                <td><span class="eh-badge">${escapeHtml(item.status || 'active')}</span></td>
                <td>${escapeHtml(item.updatedAt || item.createdAt || '-')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function render(container, context = {}) {
    if (!container) return;
    container.setAttribute('data-dashboard-role', 'institution');
    container.innerHTML = `
      <section class="eh-module-shell" data-module="${MODULE_ID}">
        <header class="eh-module-header">
          <nav aria-label="Breadcrumb" class="eh-breadcrumb">Institution / Student Welfare & Pastoral Support</nav>
          <h2>Student Welfare & Pastoral Support</h2>
          <p>${escapeHtml('Track confidential learner support cases, counseling referrals, and follow-ups.')}</p>
        </header>
        <form class="eh-module-form" data-role="create-form">
          <label>
            <span>Title / Notes</span>
            <input type="text" name="title" required maxlength="200" placeholder="Enter student welfare & pastoral support item..." />
          </label>
          <button type="submit" class="btn btn-primary">Save</button>
        </form>
        <div class="eh-module-status" aria-live="polite"></div>
        <div class="eh-module-body is-loading">Loading student welfare & pastoral support records...</div>
      </section>
    `;

    const bodyEl = container.querySelector('.eh-module-body');
    const statusEl = container.querySelector('.eh-module-status');
    const formEl = container.querySelector('[data-role="create-form"]');

    async function refresh() {
      bodyEl.classList.add('is-loading');
      try {
        const data = await fetchModuleData(context.filters || {});
        const items = Array.isArray(data) ? data : (data.items || data.records || data.data || []);
        bodyEl.innerHTML = renderRows(items);
      } catch (err) {
        bodyEl.innerHTML = `<p class="state-error">Unable to load student welfare & pastoral support: ${escapeHtml(err.message)}</p>`;
      } finally {
        bodyEl.classList.remove('is-loading');
      }
    }

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const titleInput = formEl.querySelector('input[name="title"]');
      const value = titleInput.value.trim();
      if (!value) return;
      statusEl.textContent = 'Saving...';
      try {
        await submitModuleAction({ title: value, module: MODULE_ID });
        titleInput.value = '';
        statusEl.className = 'eh-module-status state-success';
        statusEl.textContent = 'Saved successfully.';
        await refresh();
      } catch (err) {
        statusEl.className = 'eh-module-status state-error';
        statusEl.textContent = err.message;
      }
    });

    await refresh();
  }

  const mod = { id: MODULE_ID, title: 'Student Welfare & Pastoral Support', endpoint: API_ENDPOINT, render, fetchModuleData, submitModuleAction };

  if (typeof window !== 'undefined') {
    window.EHDashboardModules = window.EHDashboardModules || {};
    window.EHDashboardModules['institution:' + MODULE_ID] = mod;
    if (typeof window['registerInstitutionDashboardModule'] === 'function') {
      window['registerInstitutionDashboardModule'](MODULE_ID, mod);
    }
  }
})();
