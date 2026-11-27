/**
 * ExpertHub Confirmation Dialog (components/confirm-dialog.js)
 * Promise-based confirmation modal supporting severity variants and
 * optional typed-phrase verification for destructive operations.
 */
(function (global) {
  'use strict';

  const ConfirmDialog = {
    ask(options = {}) {
      return new Promise((resolve) => {
        const title = options.title || 'Confirm Action';
        const message = options.message || 'Are you sure you want to proceed?';
        const confirmText = options.confirmText || 'Confirm';
        const cancelText = options.cancelText || 'Cancel';
        const requirePhrase = options.requirePhrase || '';
        const btnBg = options.variant === 'danger' ? '#dc2626' : options.variant === 'warning' ? '#d97706' : '#2563eb';

        let resolved = false;
        const finish = (val) => {
          if (resolved) return;
          resolved = true;
          resolve(val);
        };

        const phraseHtml = requirePhrase
          ? `
          <div style="margin-top:14px;">
            <label style="display:block;font-size:13px;margin-bottom:6px;">
              Type <strong>${requirePhrase}</strong> to confirm:
            </label>
            <input type="text" id="eh-confirm-phrase-input" autocomplete="off"
              style="width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:14px;" />
          </div>`
          : '';

        const bodyHtml = `
          <p style="margin:0;font-size:14px;line-height:1.5;">${message}</p>
          ${phraseHtml}
        `;

        const footerHtml = `
          <button type="button" id="eh-confirm-cancel"
            style="padding:8px 14px;border-radius:6px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:500;">
            ${cancelText}
          </button>
          <button type="button" id="eh-confirm-ok" ${requirePhrase ? 'disabled' : ''}
            style="padding:8px 16px;border-radius:6px;border:none;background:${btnBg};color:#fff;cursor:pointer;font-weight:600;opacity:${requirePhrase ? '0.5' : '1'};">
            ${confirmText}
          </button>
        `;

        if (!global.EHModalManager) {
          finish(window.confirm(message));
          return;
        }

        const modal = global.EHModalManager.open({
          id: 'eh-confirm-dialog',
          title,
          bodyHtml,
          footerHtml,
          size: 'sm',
          onClose: () => finish(false),
          onMount: (dialog) => {
            const okBtn = dialog.querySelector('#eh-confirm-ok');
            const cancelBtn = dialog.querySelector('#eh-confirm-cancel');
            const phraseInput = dialog.querySelector('#eh-confirm-phrase-input');

            if (phraseInput && okBtn) {
              phraseInput.addEventListener('input', () => {
                const matches = phraseInput.value.trim() === requirePhrase;
                okBtn.disabled = !matches;
                okBtn.style.opacity = matches ? '1' : '0.5';
              });
            }

            cancelBtn.addEventListener('click', () => {
              finish(false);
              modal.close({ force: true });
            });

            okBtn.addEventListener('click', () => {
              finish(true);
              modal.close({ force: true });
            });
          }
        });
      });
    }
  };

  global.EHConfirm = ConfirmDialog;
})(window);
