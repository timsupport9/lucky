/**
 * ExpertHub Calendar Sync & ICS Feed Modal (components/calendar-sync-modal.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const CalendarSyncModal = {
    open(options = {}) {
      const feedUrl = options.feedUrl || `${window.location.origin}/api/calendar/feed.ics`;
      const lastSync = options.lastSync || 'Not synced yet';

      const bodyHtml = `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <p style="margin:0;font-size:14px;color:#334155;">
            Subscribe to your ExpertHub schedule in Google Calendar, Apple Calendar, or Outlook using your private feed URL.
          </p>
          <div>
            <label style="display:block;font-size:12.5px;font-weight:600;margin-bottom:6px;">Calendar Subscription Feed (.ics)</label>
            <div style="display:flex;gap:8px;">
              <input type="text" readonly value="${esc(feedUrl)}" id="eh-ics-feed-input"
                style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;background:#f8fafc;" />
              <button type="button" id="eh-copy-ics-btn"
                style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                Copy URL
              </button>
            </div>
          </div>
          <div style="padding:12px 14px;border-radius:8px;background:#f1f5f9;font-size:13px;color:#475569;">
            <strong>Sync Status:</strong> ${esc(lastSync)}<br />
            <span>External calendar clients typically refresh subscribed feeds every 15–60 minutes.</span>
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <a href="${esc(feedUrl)}" download="experthub-schedule.ics"
              style="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;text-decoration:none;color:#0f172a;font-size:13px;font-weight:600;">
              Download .ics Snapshot
            </a>
          </div>
        </div>
      `;

      if (global.EHModalManager) {
        return global.EHModalManager.open({
          id: 'eh-calendar-sync-modal',
          title: options.title || 'Calendar Sync & Feed',
          bodyHtml,
          size: 'md',
          onMount: (dialog) => {
            const btn = dialog.querySelector('#eh-copy-ics-btn');
            const input = dialog.querySelector('#eh-ics-feed-input');
            if (btn && input) {
              btn.addEventListener('click', async () => {
                try {
                  await navigator.clipboard.writeText(input.value);
                } catch (_) {
                  input.select();
                  document.execCommand('copy');
                }
                if (global.EHToast) global.EHToast.success('Calendar feed URL copied');
              });
            }
          }
        });
      }
      return null;
    }
  };

  global.EHCalendarSyncModal = CalendarSyncModal;
})(window);
