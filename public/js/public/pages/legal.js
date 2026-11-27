/**
 * ExpertHub Legal & Policy Hub (public/js/public/pages/legal.js)
 * Renders Terms of Service, Privacy Policy, Refund Policy, and Acceptable Use Policy.
 */
(function (global) {
  'use strict';

  const DOCS = {
    terms: {
      title: 'Terms of Service',
      updated: '2026-01-15',
      body: 'By accessing ExpertHub, you agree to abide by platform usage rules, provide accurate account credentials, and honor confirmed booking and course enrollment commitments.'
    },
    privacy: {
      title: 'Privacy Policy',
      updated: '2026-01-15',
      body: 'ExpertHub collects only the profile, academic, scheduling, and transaction data required to operate consultations, courses, institutional programmes, and security audit logs.'
    },
    refunds: {
      title: 'Refund & Cancellation Policy',
      updated: '2026-01-15',
      body: 'Eligible consultation cancellations made prior to the scheduled cutoff window are credited back to the user wallet or original payment method per service terms.'
    },
    acceptable_use: {
      title: 'Acceptable Use Policy',
      updated: '2026-01-15',
      body: 'Users, experts, and institutions must not upload infringing or harmful materials, bypass assessment proctoring controls, or attempt unauthorized access to platform accounts.'
    }
  };

  const LegalPage = {
    render(container, activeDoc = 'terms') {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      let current = DOCS[activeDoc] ? activeDoc : 'terms';

      const draw = () => {
        const tabsHtml = Object.entries(DOCS)
          .map(
            ([key, doc]) => `
            <button type="button" data-doc="${key}" style="
              padding:8px 14px;border-radius:8px;cursor:pointer;font-weight:600;font-size:13px;
              border:1px solid ${current === key ? '#1e3a8a' : '#cbd5e1'};
              background:${current === key ? '#1e3a8a' : '#fff'};
              color:${current === key ? '#fff' : '#0f172a'};
            ">${doc.title}</button>`
          )
          .join('');

        const doc = DOCS[current];
        target.innerHTML = `
          <section class="eh-page eh-legal-page" style="max-width:820px;margin:36px auto;padding:24px;">
            <h1 style="margin:0 0 14px;font-size:28px;">Legal & Policies</h1>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px;">${tabsHtml}</div>
            <article style="border:1px solid #e2e8f0;border-radius:12px;padding:24px;background:#fff;">
              <h2 style="margin:0 0 6px;font-size:20px;">${doc.title}</h2>
              <div style="font-size:12.5px;color:#64748b;margin-bottom:14px;">Last updated: ${doc.updated}</div>
              <p style="margin:0;line-height:1.65;color:#1e293b;">${doc.body}</p>
            </article>
          </section>
        `;

        target.querySelectorAll('button[data-doc]').forEach((btn) => {
          btn.addEventListener('click', () => {
            current = btn.dataset.doc;
            draw();
          });
        });
      };

      draw();
    }
  };

  global.EHLegalPage = LegalPage;
})(window);
