/**
 * ExpertHub Admin Runtime Feature Flags (public/js/dashboards/admin/feature-flags.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const AdminFeatureFlagsView = {
    render(container, flags = [], onToggle = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(flags) ? flags : [];
      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:780px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Runtime Feature Flags</h2>
          <div style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff;">
            ${list
              .map(
                (f) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid #f1f5f9;gap:12px;">
                  <div>
                    <div style="font-weight:600;font-size:14.5px;">${esc(f.label || f.key)}</div>
                    <div style="font-size:12.5px;color:#64748b;"><code>${esc(f.key)}</code> — ${esc(f.description || '')}</div>
                  </div>
                  <input type="checkbox" data-flag-key="${esc(f.key)}" ${f.enabled ? 'checked' : ''}
                    style="width:18px;height:18px;cursor:pointer;" />
                </div>`
              )
              .join('')}
          </div>
        </div>
      `;

      target.querySelectorAll('input[data-flag-key]').forEach((cb) => {
        cb.addEventListener('change', (e) => {
          const key = e.target.dataset.flagKey;
          const enabled = e.target.checked;
          if (typeof onToggle === 'function') onToggle(key, enabled);
          if (global.EHToast) {
            global.EHToast.info(`Feature "${key}" ${enabled ? 'enabled' : 'disabled'}`);
          }
        });
      });
    }
  };

  global.EHAdminFeatureFlagsView = AdminFeatureFlagsView;
})(window);
