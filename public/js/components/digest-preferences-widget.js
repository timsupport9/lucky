/**
 * ExpertHub Notification Digest Cadence & Dispatch Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHDigestPreferencesWidget = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      };

      const prefRes = await fetch('/api/notification-digests/preferences', { headers });
      const prefData = await prefRes.json();
      const prefs = prefData.preferences || { frequency: 'daily' };

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Notification Digest Settings</h3>
          <label>Cadence:
            <select id="eh-digest-freq">
              <option value="instant" ${prefs.frequency === 'instant' ? 'selected' : ''}>Instant</option>
              <option value="daily" ${prefs.frequency === 'daily' ? 'selected' : ''}>Daily Digest</option>
              <option value="weekly" ${prefs.frequency === 'weekly' ? 'selected' : ''}>Weekly Digest</option>
              <option value="muted" ${prefs.frequency === 'muted' ? 'selected' : ''}>Muted</option>
            </select>
          </label>
          <button id="eh-digest-save" class="eh-btn eh-btn-primary">Save Preferences</button>
          <button id="eh-digest-flush" class="eh-btn eh-btn-secondary">Flush Now</button>
          <div id="eh-digest-status" style="margin-top:0.75rem;"></div>
        </div>
      `;

      container.querySelector('#eh-digest-save').addEventListener('click', async () => {
        const frequency = container.querySelector('#eh-digest-freq').value;
        const res = await fetch('/api/notification-digests/preferences', {
          method: 'PUT',
          headers,
          body: JSON.stringify({ frequency })
        });
        const data = await res.json();
        container.querySelector('#eh-digest-status').textContent = data.ok
          ? `Saved digest cadence: ${esc(data.preferences.frequency)}`
          : 'Failed to save preferences';
      });

      container.querySelector('#eh-digest-flush').addEventListener('click', async () => {
        const res = await fetch('/api/notification-digests/flush', {
          method: 'POST',
          headers,
          body: JSON.stringify({})
        });
        const data = await res.json();
        container.querySelector('#eh-digest-status').textContent = data.ok
          ? `Dispatched digest with ${esc(data.digest.itemCount)} item(s)`
          : 'Flush failed';
      });
    }
  };

  global.EHDigestPreferencesWidget = EHDigestPreferencesWidget;
})(window);
