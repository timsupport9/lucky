/**
 * ExpertHub Learner Referral Program View (public/dashboards/user/referrals.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserReferralsView = {
    render(container, data = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const code = data.code || 'EH-REF-DEMO01';
      const totalReferrals = Number(data.totalReferrals || 0);
      const rewardsEarned = Number(data.rewardsEarned || 0);

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:740px;">
          <h2 style="margin:0 0 14px;font-size:20px;">Invite &amp; Earn Referrals</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:16px;">
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;background:#fff;">
              <div style="font-size:12px;color:#64748b;">Your Referral Code</div>
              <div style="font-family:monospace;font-size:17px;font-weight:700;color:#1e3a8a;margin-top:4px;">${esc(code)}</div>
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;background:#fff;">
              <div style="font-size:12px;color:#64748b;">Successful Referrals</div>
              <div style="font-size:20px;font-weight:700;margin-top:4px;">${totalReferrals}</div>
            </div>
            <div style="border:1px solid #e2e8f0;border-radius:10px;padding:14px;background:#fff;">
              <div style="font-size:12px;color:#64748b;">Rewards Earned</div>
              <div style="font-size:20px;font-weight:700;color:#0f766e;margin-top:4px;">KES ${rewardsEarned.toLocaleString()}</div>
            </div>
          </div>
          <button type="button" id="eh-copy-ref-code" style="padding:8px 16px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
            Copy Referral Code
          </button>
        </div>
      `;

      target.querySelector('#eh-copy-ref-code').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code);
        } catch (_) {}
        if (global.EHToast) global.EHToast.success(`Copied referral code ${code}`);
      });
    }
  };

  global.EHUserReferralsView = UserReferralsView;
})(window);
