/**
 * ExpertHub Learner Help Center (public/dashboards/user/help-center.js)
 */
(function (global) {
  'use strict';

  const FAQS = [
    { q: 'How do I join a scheduled consultation?', a: 'Open your Consultations tab 10 minutes before your session start time and click Join Room.' },
    { q: 'Where do I download my course certificates?', a: 'Go to Certificates once a course and its required assessments are completed to view or download your certificate.' },
    { q: 'How do wallet top-ups and refunds work?', a: 'Wallet balances can be topped up via supported payment methods; eligible cancellations return funds to your wallet.' }
  ];

  const UserHelpCenterView = {
    render(container) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:760px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Learner Help Center</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${FAQS.map(
              (f) => `
              <details style="border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;background:#fff;">
                <summary style="font-weight:600;cursor:pointer;font-size:14.5px;">${f.q}</summary>
                <p style="margin:10px 0 0;font-size:13.5px;color:#475569;line-height:1.55;">${f.a}</p>
              </details>`
            ).join('')}
          </div>
        </div>
      `;
    }
  };

  global.EHUserHelpCenterView = UserHelpCenterView;
})(window);
