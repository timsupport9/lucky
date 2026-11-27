/**
 * ExpertHub Expert Assessment Builder (public/dashboards/expert/assessment-builder.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const AssessmentBuilderView = {
    render(container, initialQuestions = [], onSave = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const questions = Array.isArray(initialQuestions) ? initialQuestions.slice() : [];

      const draw = () => {
        target.innerHTML = `
          <div class="eh-dash-section" style="max-width:780px;">
            <h2 style="margin:0 0 14px;font-size:20px;">Assessment Builder</h2>
            <form id="eh-add-question-form" style="display:flex;flex-direction:column;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;margin-bottom:16px;">
              <input type="text" name="prompt" placeholder="Question prompt..." required
                style="padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13.5px;" />
              <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <input type="text" name="optionsCsv" placeholder="Options (comma-separated)" required
                  style="flex:2;min-width:200px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13.5px;" />
                <input type="text" name="correctAnswer" placeholder="Correct answer" required
                  style="flex:1;min-width:140px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13.5px;" />
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#0f766e;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                  + Add Question
                </button>
                <button type="button" id="eh-save-assessment-btn" style="padding:8px 16px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
                  Save Assessment (${questions.length})
                </button>
              </div>
            </form>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${questions
                .map(
                  (q, idx) => `
                  <div style="padding:12px 14px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;font-size:13.5px;">
                    <strong>Q${idx + 1}:</strong> ${esc(q.prompt)} <span style="color:#16a34a;margin-left:8px;">[Answer: ${esc(q.correctAnswer)}]</span>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        `;

        target.querySelector('#eh-add-question-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const opts = String(fd.get('optionsCsv') || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          questions.push({
            id: `q_${Date.now()}`,
            prompt: String(fd.get('prompt') || '').trim(),
            options: opts,
            correctAnswer: String(fd.get('correctAnswer') || '').trim()
          });
          draw();
        });

        target.querySelector('#eh-save-assessment-btn').addEventListener('click', () => {
          if (typeof onSave === 'function') onSave(questions);
          if (global.EHToast) global.EHToast.success('Assessment saved');
        });
      };

      draw();
    }
  };

  global.EHAssessmentBuilderView = AssessmentBuilderView;
})(window);
