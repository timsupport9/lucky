/**
 * ExpertHub Event RSVP & Pass Card Component (public/js/components/event-rsvp-card.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EventRsvpCard = {
    render(container, event = {}, onRsvp = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const title = event.title || 'Workshop Session';
      const startsAt = event.startsAt || 'TBD';
      const mode = event.mode || 'online';
      const goingCount = Number(event.goingCount || 0);
      const capacity = Number(event.capacity || 100);
      const ticketCode = event.ticketCode || '';

      target.innerHTML = `
        <div class="eh-event-rsvp-card" style="
          border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;background:#fff;
          display:flex;flex-direction:column;gap:10px;max-width:420px;
        ">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-size:11px;font-weight:700;text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#eff6ff;color:#1e3a8a;">
              ${esc(mode)}
            </span>
            <span style="font-size:12px;color:#64748b;">${goingCount} / ${capacity} attending</span>
          </div>
          <div style="font-size:16px;font-weight:700;color:#0f172a;">${esc(title)}</div>
          <div style="font-size:13px;color:#475569;">Starts: ${esc(startsAt)}</div>
          ${ticketCode ? `<div style="font-family:monospace;font-size:12.5px;padding:8px 10px;border-radius:8px;background:#f8fafc;border:1px dashed #94a3b8;">Pass: ${esc(ticketCode)}</div>` : ''}
          <div style="display:flex;gap:8px;margin-top:4px;">
            <button type="button" id="eh-rsvp-going-btn" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
              RSVP Going
            </button>
            <button type="button" id="eh-rsvp-cancel-btn" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-weight:600;cursor:pointer;font-size:13px;">
              Cancel
            </button>
          </div>
        </div>
      `;

      target.querySelector('#eh-rsvp-going-btn').addEventListener('click', async () => {
        if (typeof onRsvp === 'function') await onRsvp(event.id, 'going');
        if (global.EHToast) global.EHToast.success(`RSVP confirmed for ${title}`);
      });

      target.querySelector('#eh-rsvp-cancel-btn').addEventListener('click', async () => {
        if (typeof onRsvp === 'function') await onRsvp(event.id, 'cancelled');
        if (global.EHToast) global.EHToast.info('RSVP updated to cancelled');
      });
    }
  };

  global.EHEventRsvpCard = EventRsvpCard;
})(window);
