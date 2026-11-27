/**
 * ExpertHub Metric / KPI Summary Card Component (public/js/components/kpi-card.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const KPICard = {
    render(container, options = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const label = options.label || 'Metric';
      const value = options.value !== undefined ? options.value : '0';
      const delta = options.delta || '';
      const positive = options.positive !== false;

      target.innerHTML = `
        <div class="eh-kpi-card" style="
          border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;background:#fff;
          display:flex;flex-direction:column;gap:6px;min-width:160px;
        ">
          <div style="font-size:12px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:.04em;">
            ${esc(label)}
          </div>
          <div style="font-size:24px;font-weight:800;color:#0f172a;">
            ${esc(value)}
          </div>
          ${delta ? `<div style="font-size:12px;font-weight:600;color:${positive ? '#15803d' : '#b91c1c'};">${esc(delta)}</div>` : ''}
        </div>
      `;
    }
  };

  global.EHKPICard = KPICard;
})(window);
