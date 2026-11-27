/**
 * ExpertHub Learner Account Settings (public/dashboards/user/settings.js)
 */
(function (global) {
  'use strict';

  const UserSettingsView = {
    render(container, initialPrefs = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const prefs = Object.assign(
        {
          locale: 'en',
          timezone: 'Africa/Nairobi',
          theme: 'system',
          emailNotifications: true,
          pushNotifications: true
        },
        initialPrefs
      );

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:640px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Account & Preferences</h2>
          <form id="eh-user-settings-form" style="display:flex;flex-direction:column;gap:14px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;">
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Language</label>
              <select name="locale" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;">
                <option value="en" ${prefs.locale === 'en' ? 'selected' : ''}>English</option>
                <option value="sw" ${prefs.locale === 'sw' ? 'selected' : ''}>Kiswahili</option>
                <option value="fr" ${prefs.locale === 'fr' ? 'selected' : ''}>Français</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Timezone</label>
              <input type="text" name="timezone" value="${prefs.timezone}" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;" />
            </div>
            <div>
              <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Appearance Theme</label>
              <select name="theme" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;">
                <option value="system" ${prefs.theme === 'system' ? 'selected' : ''}>System Default</option>
                <option value="light" ${prefs.theme === 'light' ? 'selected' : ''}>Light</option>
                <option value="dark" ${prefs.theme === 'dark' ? 'selected' : ''}>Dark</option>
              </select>
            </div>
            <label style="display:flex;align-items:center;gap:8px;font-size:14px;">
              <input type="checkbox" name="emailNotifications" ${prefs.emailNotifications ? 'checked' : ''} />
              <span>Receive email updates for bookings, reminders, and receipts</span>
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:14px;">
              <input type="checkbox" name="pushNotifications" ${prefs.pushNotifications ? 'checked' : ''} />
              <span>Enable real-time in-app & push notifications</span>
            </label>
            <div style="display:flex;justify-content:flex-end;margin-top:6px;">
              <button type="submit" style="padding:9px 18px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;">
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      `;

      target.querySelector('#eh-user-settings-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const updated = {
          locale: fd.get('locale'),
          timezone: fd.get('timezone'),
          theme: fd.get('theme'),
          emailNotifications: fd.get('emailNotifications') === 'on',
          pushNotifications: fd.get('pushNotifications') === 'on'
        };

        if (global.EHi18n && typeof global.EHi18n.setLocale === 'function') {
          await global.EHi18n.setLocale(updated.locale);
        }

        try {
          const token = localStorage.getItem('eh_token') || sessionStorage.getItem('eh_token');
          await fetch('/api/preferences', {
            method: 'PATCH',
            headers: Object.assign(
              { 'Content-Type': 'application/json' },
              token ? { Authorization: `Bearer ${token}` } : {}
            ),
            body: JSON.stringify(updated)
          });
        } catch (_) {}

        if (global.EHToast) global.EHToast.success('Preferences saved');
      });
    }
  };

  global.EHUserSettingsView = UserSettingsView;
})(window);
