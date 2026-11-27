/**
 * ExpertHub Widget Error Boundary (components/error-boundary.js)
 * Isolates rendering or async data failures to individual dashboard widgets
 * with safe fallback UI and one-click retry handlers.
 */
(function (global) {
  'use strict';

  function escapeText(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const ErrorBoundary = {
    async run(container, renderFn, options = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const label = options.widgetName || 'Module';
      try {
        await renderFn(target);
      } catch (err) {
        console.error(`[EHErrorBoundary] Failure in ${label}:`, err);
        if (global.EHTelemetry) {
          global.EHTelemetry.captureError({
            type: 'widget.render_error',
            widget: label,
            message: err && err.message ? err.message : String(err),
            stack: err && err.stack ? String(err.stack).slice(0, 1200) : ''
          });
        }

        target.innerHTML = `
          <div class="eh-error-boundary" role="alert" style="
            border:1px solid #fecaca;background:#fef2f2;color:#991b1b;
            border-radius:10px;padding:18px;text-align:center;margin:8px 0;
          ">
            <div style="font-weight:600;font-size:15px;margin-bottom:4px;">
              Unable to load ${escapeText(label)}
            </div>
            <div style="font-size:13px;opacity:.85;margin-bottom:12px;">
              ${escapeText(err && err.message ? err.message : 'An unexpected rendering error occurred.')}
            </div>
            <button type="button" class="eh-eb-retry-btn" style="
              background:#dc2626;color:#fff;border:none;border-radius:6px;
              padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer;
            ">Retry</button>
          </div>
        `;

        const retryBtn = target.querySelector('.eh-eb-retry-btn');
        if (retryBtn) {
          retryBtn.addEventListener('click', () => {
            this.run(target, renderFn, options);
          });
        }
      }
    }
  };

  global.EHErrorBoundary = ErrorBoundary;
})(window);
