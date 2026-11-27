/**
 * ExpertHub Expert Help Center (public/dashboards/expert/help-center.js)
 */
(function (global) {
  'use strict';

  const GUIDES = [
    { q: 'How do I set buffer times between consultations?', a: 'Open Availability or Practice Settings to configure pre- and post-session buffers so back-to-back sessions never overlap.' },
    { q: 'When are course and consultation earnings eligible for payout?', a: 'Earnings clear once sessions or enrollment settlement windows complete without active disputes.' },
    { q: 'How do I structure modules and assessments in Course Builder?', a: 'Group lessons logically by module, attach downloadable resources, and attach completion assessments where required.' }
  ];

  const ExpertHelpCenterView = {
    render(container) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:760px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Expert Handbook & Support</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${GUIDES.map(
              (g) => `
              <details style="border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;background:#fff;">
                <summary style="font-weight:600;cursor:pointer;font-size:14.5px;">${g.q}</summary>
                <p style="margin:10px 0 0;font-size:13.5px;color:#475569;line-height:1.55;">${g.a}</p>
              </details>`
            ).join('')}
          </div>
        </div>
      `;
    }
  };

  global.EHExpertHelpCenterView = ExpertHelpCenterView;
})(window);
