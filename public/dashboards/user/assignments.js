/**
 * ExpertHub Learner Assignments & Submissions View (public/dashboards/user/assignments.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const UserAssignmentsView = {
    render(container, items = [], onSubmit = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const list = Array.isArray(items) ? items : [];
      target.innerHTML = `
        <div class="eh-dash-section" style="max-width:840px;">
          <h2 style="margin:0 0 14px;font-size:20px;">Assignments &amp; Deliverables</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${
              list.length > 0
                ? list
                    .map(
                      (a) => `
                      <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#fff;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
                          <div style="font-weight:700;font-size:15px;color:#0f172a;">${esc(a.title)}</div>
                          <span style="font-size:12px;font-weight:600;color:#475569;">Max: ${esc(a.maxPoints || 100)} pts</span>
                        </div>
                        <div style="font-size:12.5px;color:#64748b;margin-top:4px;">Course: ${esc(a.courseId || 'General')} • Status: ${esc(a.status || 'open')}</div>
                        <form data-asg-form="${esc(a.id)}" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
                          <input type="text" name="content" placeholder="Submission notes or link" required
                            style="flex:1;min-width:220px;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
                          <button type="submit" style="padding:7px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:12.5px;">
                            Submit
                          </button>
                        </form>
                      </div>`
                    )
                    .join('')
                : '<div style="color:#64748b;font-size:13.5px;">No assignments posted yet.</div>'
            }
          </div>
        </div>
      `;

      target.querySelectorAll('form[data-asg-form]').forEach((form) => {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const asgId = form.dataset.asgForm;
          const content = String(form.elements.content.value || '').trim();
          if (typeof onSubmit === 'function') await onSubmit(asgId, { content });
          form.reset();
          if (global.EHToast) global.EHToast.success('Assignment submitted');
        });
      });
    }
  };

  global.EHUserAssignmentsView = UserAssignmentsView;
})(window);
