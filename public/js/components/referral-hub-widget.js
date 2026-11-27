/**
 * ExpertHub Referral Code & Attribution Tracker Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHReferralHubWidget = {
    async render(container) {
      if (!container) return;
      const token = localStorage.getItem('eh_token') || '';
      const res = await fetch('/api/referral-attribution/my-code', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();

      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Referral Rewards &amp; Attribution</h3>
          <p>Your Referral Code: <code>${esc(data.referralCode || 'EH-MEMBER')}</code></p>
          <p>Qualified &amp; Unlocked Rewards: <strong>${esc(data.currency || 'KES')} ${esc(data.unlockedRewards || 0)}</strong></p>
          <p>Total Referred Signups: <strong>${esc(data.totalReferrals || 0)}</strong></p>
        </div>
      `;
    }
  };

  global.EHReferralHubWidget = EHReferralHubWidget;
})(window);
