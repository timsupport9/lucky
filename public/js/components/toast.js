/**
 * ExpertHub Toast Notification Queue (components/toast.js)
 * Non-blocking status toasts supporting success, info, warning, error,
 * and optional undo action callbacks.
 */
(function (global) {
  'use strict';

  const VARIANT_STYLES = {
    success: { bg: '#065f46', border: '#10b981', icon: '✓' },
    error: { bg: '#7f1d1d', border: '#ef4444', icon: '!' },
    warning: { bg: '#78350f', border: '#f59e0b', icon: '⚠' },
    info: { bg: '#1e3a8a', border: '#3b82f6', icon: 'i' }
  };

  class ToastManager {
    constructor() {
      this.container = null;
      this.maxVisible = 5;
    }

    _ensureContainer() {
      if (this.container && document.body.contains(this.container)) return this.container;
      const el = document.createElement('div');
      el.id = 'eh-toast-container';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'false');
      el.style.cssText = `
        position:fixed;bottom:20px;right:20px;z-index:9999;
        display:flex;flex-direction:column;gap:10px;max-width:380px;width:calc(100vw - 40px);
        pointer-events:none;
      `;
      document.body.appendChild(el);
      this.container = el;
      return el;
    }

    show(message, options = {}) {
      const root = this._ensureContainer();
      const variant = VARIANT_STYLES[options.type] ? options.type : 'info';
      const style = VARIANT_STYLES[variant];
      const duration = typeof options.duration === 'number' ? options.duration : 4500;

      while (root.children.length >= this.maxVisible) {
        root.firstElementChild.remove();
      }

      const toast = document.createElement('div');
      toast.className = `eh-toast eh-toast-${variant}`;
      toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');
      toast.style.cssText = `
        pointer-events:auto;background:${style.bg};color:#ffffff;
        border-left:4px solid ${style.border};border-radius:8px;
        padding:12px 14px;box-shadow:0 10px 25px rgba(0,0,0,0.25);
        display:flex;align-items:flex-start;gap:10px;font-size:14px;line-height:1.4;
        transition:opacity .2s ease, transform .2s ease;
      `;

      const iconSpan = document.createElement('span');
      iconSpan.textContent = style.icon;
      iconSpan.style.cssText = `
        display:inline-flex;align-items:center;justify-content:center;
        width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,0.18);
        font-weight:700;font-size:12px;flex-shrink:0;margin-top:1px;
      `;

      const body = document.createElement('div');
      body.style.flex = '1';
      if (options.title) {
        const titleEl = document.createElement('div');
        titleEl.textContent = options.title;
        titleEl.style.fontWeight = '600';
        titleEl.style.marginBottom = '2px';
        body.appendChild(titleEl);
      }
      const msgEl = document.createElement('div');
      msgEl.textContent = String(message || '');
      body.appendChild(msgEl);

      toast.appendChild(iconSpan);
      toast.appendChild(body);

      if (options.actionLabel && typeof options.onAction === 'function') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.textContent = options.actionLabel;
        actionBtn.style.cssText = `
          background:rgba(255,255,255,0.2);color:#fff;border:none;
          border-radius:4px;padding:4px 8px;font-size:12px;font-weight:600;cursor:pointer;
        `;
        actionBtn.addEventListener('click', () => {
          options.onAction();
          dismiss();
        });
        toast.appendChild(actionBtn);
      }

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.innerHTML = '&times;';
      closeBtn.setAttribute('aria-label', 'Dismiss notification');
      closeBtn.style.cssText = `
        background:none;border:none;color:rgba(255,255,255,0.8);
        font-size:18px;line-height:1;cursor:pointer;padding:0 2px;
      `;
      toast.appendChild(closeBtn);

      let timer = null;
      const dismiss = () => {
        if (timer) clearTimeout(timer);
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(6px)';
        setTimeout(() => toast.remove(), 200);
      };

      closeBtn.addEventListener('click', dismiss);
      root.appendChild(toast);

      if (duration > 0) {
        timer = setTimeout(dismiss, duration);
      }

      return { dismiss };
    }

    success(msg, opts = {}) {
      return this.show(msg, Object.assign({}, opts, { type: 'success' }));
    }

    error(msg, opts = {}) {
      return this.show(msg, Object.assign({ duration: 6500 }, opts, { type: 'error' }));
    }

    warning(msg, opts = {}) {
      return this.show(msg, Object.assign({}, opts, { type: 'warning' }));
    }

    info(msg, opts = {}) {
      return this.show(msg, Object.assign({}, opts, { type: 'info' }));
    }
  }

  global.EHToast = new ToastManager();
})(window);
