/**
 * ExpertHub Release Manifest & Build Integrity Inspector Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHReleaseManifestBadge = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const res = await fetch('/api/release-manifests', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      const latest = (data.manifests && data.manifests[0]) || null;

      container.innerHTML = `
        <div class="eh-card" style="padding:1rem;border:1px solid #e2e8f0;border-radius:10px;">
          <strong>Active Release Manifest:</strong>
          ${
            latest
              ? `<code>${esc(latest.releaseTag)}</code> (${esc(latest.environment)}, wiring <code>${esc(latest.wiringVersion)}</code>, mig <code>${esc(latest.latestMigration)}</code>)`
              : '<span>No manifest published yet</span>'
          }
        </div>
      `;
    }
  };

  global.EHReleaseManifestBadge = EHReleaseManifestBadge;
})(window);
