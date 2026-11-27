/**
 * ExpertHub Empty State Renderer (components/empty-state.js)
 * Renders consistent empty list/table states with customizable icons and CTAs.
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const EmptyState = {
    render(options = {}) {
      const icon = options.icon || '📭';
      const title = options.title || 'Nothing here yet';
      const description = options.description || 'Records will appear here once created or matched by your filters.';
      const actionHtml = options.actionLabel
        ? `<button type="button" class="eh-empty-cta" style="
            margin-top:14px;background:var(--eh-primary, #2563eb);color:#fff;
            border:none;border-radius:8px;padding:9px 16px;font-size:13px;font-weight:600;cursor:pointer;
          ">${esc(options.actionLabel)}</button>`
        : '';

      return `
        <div class="eh-empty-state" style="
          text-align:center;padding:42px 20px;border:1px dashed var(--eh-border, #cbd5e1);
          border-radius:12px;background:var(--eh-surface-muted, rgba(248,250,252,0.6));
        ">
          <div style="font-size:34px;margin-bottom:10px;" aria-hidden="true">${icon}</div>
          <h4 style="margin:0 0 6px;font-size:16px;font-weight:600;">${esc(title)}</h4>
          <p style="margin:0 auto;max-width:420px;font-size:13.5px;opacity:0.78;line-height:1.5;">${esc(description)}</p>
          ${actionHtml}
        </div>
      `;
    },

    mount(container, options = {}) {
      const el = typeof container === 'string' ? document.querySelector(container) : container;
      if (!el) return;
      el.innerHTML = this.render(options);
      if (options.actionLabel && typeof options.onAction === 'function') {
        const btn = el.querySelector('.eh-empty-cta');
        if (btn) btn.addEventListener('click', options.onAction);
      }
    }
  };

  global.EHEmptyState = EmptyState;
})(window);
