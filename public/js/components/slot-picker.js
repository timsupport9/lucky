/**
 * ExpertHub Availability Slot Picker Component (public/js/components/slot-picker.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const SlotPicker = {
    render(container, slots = [], onSelect = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(slots) ? slots : [];
      target.innerHTML = `
        <div class="eh-slot-picker" style="display:flex;flex-wrap:wrap;gap:8px;">
          ${
            list.length > 0
              ? list
                  .map((s) => {
                    const isOpen = (s.status || 'open') === 'open';
                    return `<button type="button" data-slot-id="${esc(s.id)}" ${!isOpen ? 'disabled' : ''}
                      style="padding:8px 12px;border-radius:8px;border:1px solid ${isOpen ? '#1e3a8a' : '#cbd5e1'};background:${isOpen ? '#eff6ff' : '#f1f5f9'};color:${isOpen ? '#1e3a8a' : '#94a3b8'};font-size:12.5px;font-weight:600;cursor:${isOpen ? 'pointer' : 'not-allowed'};">
                      ${esc(s.startAt)}
                    </button>`;
                  })
                  .join('')
              : '<div style="font-size:13px;color:#64748b;">No availability slots published.</div>'
          }
        </div>
      `;

      target.querySelectorAll('button[data-slot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof onSelect === 'function') onSelect(btn.dataset.slotId);
        });
      });
    }
  };

  global.EHSlotPicker = SlotPicker;
})(window);
