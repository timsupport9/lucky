/**
 * ExpertHub Institution Onboarding Checklist View (public/js/dashboards/institution/onboarding.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const InstitutionOnboardingView = {
    render(container, steps = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(steps) && steps.length > 0
        ? steps.slice()
        : [
            { id: 'brand', title: 'Configure Institution Branding & Logo', completed: true },
            { id: 'cohorts', title: 'Create Initial Trainee Cohort', completed: false },
            { id: 'seats', title: 'Allocate Licence Seats & Billing Contact', completed: false },
            { id: 'programmes', title: 'Assign Accredited Courses & Assessments', completed: false }
          ];

      const done = list.filter((s) => s.completed).length;
      const pct = Math.round((done / list.length) * 100);

      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:740px;">
          <h2 style="margin:0 0 10px;font-size:20px;">Institution Setup Checklist (${pct}%)</h2>
          <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:16px;">
            <div style="height:100%;width:${pct}%;background:#1e3a8a;"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${list
              .map(
                (s, idx) => `
                <label style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;cursor:pointer;">
                  <span style="display:flex;align-items:center;gap:10px;">
                    <input type="checkbox" data-step-idx="${idx}" ${s.completed ? 'checked' : ''} />
                    <span style="font-weight:600;text-decoration:${s.completed ? 'line-through' : 'none'};">${esc(s.title)}</span>
                  </span>
                  <span style="font-size:12px;color:${s.completed ? '#15803d' : '#64748b'};">${s.completed ? 'Completed' : 'Pending'}</span>
                </label>`
              )
              .join('')}
          </div>
        </div>
      `;

      target.querySelectorAll('input[data-step-idx]').forEach((cb) => {
        cb.addEventListener('change', (e) => {
          const i = Number(e.target.dataset.stepIdx);
          list[i].completed = e.target.checked;
          this.render(target, list);
        });
      });
    }
  };

  global.EHInstitutionOnboardingView = InstitutionOnboardingView;
})(window);
