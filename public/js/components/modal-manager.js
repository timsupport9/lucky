/**
 * ExpertHub Unified Modal Stack Manager (components/modal-manager.js)
 * Manages stacked modals, z-index layering, body scroll locking,
 * focus trapping, dirty-form dismissal protection, and focus restoration.
 */
(function (global) {
  'use strict';

  const SIZE_WIDTHS = {
    sm: '420px',
    md: '600px',
    lg: '820px',
    xl: '1040px'
  };

  class ModalManager {
    constructor() {
      this.stack = [];
      this.baseZIndex = 1050;
      this.container = null;
    }

    _ensureContainer() {
      if (this.container && document.body.contains(this.container)) return this.container;
      const el = document.createElement('div');
      el.id = 'eh-modal-root';
      document.body.appendChild(el);
      this.container = el;
      return el;
    }

    hasOpenModal() {
      return this.stack.length > 0;
    }

    open(options = {}) {
      const root = this._ensureContainer();
      const id = options.id || `eh-modal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      // Close existing modal with the same ID if re-opened
      if (this.stack.some((m) => m.id === id)) {
        this.close(id, { force: true });
      }

      const previousFocus = document.activeElement;
      const zIndex = this.baseZIndex + this.stack.length * 10;
      const maxWidth = SIZE_WIDTHS[options.size] || options.maxWidth || SIZE_WIDTHS.md;

      const backdrop = document.createElement('div');
      backdrop.className = 'eh-modal-backdrop';
      backdrop.dataset.modalId = id;
      backdrop.style.cssText = `
        position:fixed;inset:0;background:rgba(15,23,42,0.62);backdrop-filter:blur(2px);
        display:flex;align-items:center;justify-content:center;padding:16px;
        z-index:${zIndex};overflow-y:auto;
      `;

      const dialog = document.createElement('div');
      dialog.className = `eh-modal-dialog ${options.className || ''}`.trim();
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-labelledby', `${id}-title`);
      dialog.style.cssText = `
        background:var(--eh-surface, #ffffff);color:var(--eh-text, #0f172a);
        width:100%;max-width:${maxWidth};border-radius:12px;
        box-shadow:0 20px 40px rgba(2,6,23,0.28);overflow:hidden;
        max-height:90vh;display:flex;flex-direction:column;
      `;

      const headerHtml = options.hideHeader
        ? ''
        : `
        <div class="eh-modal-header" style="display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid var(--eh-border, #e2e8f0);">
          <h3 id="${id}-title" style="margin:0;font-size:18px;font-weight:600;">${options.title || ''}</h3>
          <button type="button" class="eh-modal-close-btn" aria-label="Close modal"
            style="background:none;border:none;font-size:22px;line-height:1;cursor:pointer;color:inherit;padding:4px 8px;">&times;</button>
        </div>`;

      const footerHtml = options.footerHtml
        ? `<div class="eh-modal-footer" style="padding:14px 20px;border-top:1px solid var(--eh-border, #e2e8f0);display:flex;justify-content:flex-end;gap:10px;">${options.footerHtml}</div>`
        : '';

      dialog.innerHTML = `
        ${headerHtml}
        <div class="eh-modal-body" style="padding:20px;overflow-y:auto;flex:1;">${options.bodyHtml || ''}</div>
        ${footerHtml}
      `;

      backdrop.appendChild(dialog);
      root.appendChild(backdrop);

      const entry = {
        id,
        backdrop,
        dialog,
        previousFocus,
        dirty: false,
        closeOnBackdrop: options.closeOnBackdrop !== false,
        onClose: typeof options.onClose === 'function' ? options.onClose : null
      };

      // Track dirty form state automatically
      dialog.addEventListener('input', () => {
        entry.dirty = true;
      });
      dialog.addEventListener('change', () => {
        entry.dirty = true;
      });

      const closeBtn = dialog.querySelector('.eh-modal-close-btn');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => this.close(id));
      }

      backdrop.addEventListener('mousedown', (e) => {
        if (e.target === backdrop && entry.closeOnBackdrop) {
          this.close(id);
        }
      });

      // Trap Tab focus inside dialog
      dialog.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          this._trapFocus(e, dialog);
        }
      });

      this.stack.push(entry);
      document.body.style.overflow = 'hidden';

      if (typeof options.onMount === 'function') {
        options.onMount(dialog, entry);
      }

      const firstFocusable = this._getFocusableElements(dialog)[0];
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        dialog.setAttribute('tabindex', '-1');
        dialog.focus();
      }

      return {
        id,
        element: dialog,
        markClean: () => {
          entry.dirty = false;
        },
        close: (opts) => this.close(id, opts)
      };
    }

    async close(id, options = {}) {
      const idx = this.stack.findIndex((m) => m.id === id);
      if (idx === -1) return false;
      const entry = this.stack[idx];

      if (entry.dirty && !options.force) {
        const proceed = global.EHConfirm
          ? await global.EHConfirm.ask({
              title: 'Unsaved Changes',
              message: 'You have unsaved changes. Discard them and close?',
              confirmText: 'Discard',
              variant: 'warning'
            })
          : window.confirm('You have unsaved changes. Discard them and close?');
        if (!proceed) return false;
      }

      this.stack.splice(idx, 1);
      entry.backdrop.remove();

      if (this.stack.length === 0) {
        document.body.style.overflow = '';
      }

      if (entry.onClose) {
        try {
          entry.onClose();
        } catch (_) {}
      }

      if (entry.previousFocus && typeof entry.previousFocus.focus === 'function') {
        entry.previousFocus.focus();
      }
      return true;
    }

    closeTop(options = {}) {
      if (this.stack.length === 0) return Promise.resolve(false);
      const top = this.stack[this.stack.length - 1];
      return this.close(top.id, options);
    }

    closeAll(options = { force: true }) {
      while (this.stack.length > 0) {
        const top = this.stack.pop();
        top.backdrop.remove();
      }
      document.body.style.overflow = '';
    }

    _getFocusableElements(container) {
      return Array.from(
        container.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    }

    _trapFocus(e, container) {
      const focusables = this._getFocusableElements(container);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  global.EHModalManager = new ModalManager();
})(window);
