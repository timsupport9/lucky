/**
 * ExpertHub Interactive Quiz & Assessment Runner (components/quiz-runner.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  class QuizRunner {
    constructor(container, quiz = {}, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.quiz = quiz; // { id, title, questions: [{ id, prompt, options: [..] }] }
      this.answers = {};
      this.onSubmit = typeof options.onSubmit === 'function' ? options.onSubmit : () => {};
    }

    render() {
      if (!this.container) return;
      const questions = Array.isArray(this.quiz.questions) ? this.quiz.questions : [];

      const qHtml = questions
        .map((q, idx) => {
          const opts = (q.options || [])
            .map(
              (opt, oIdx) => `
              <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;cursor:pointer;font-size:13.5px;">
                <input type="radio" name="eh-q-${esc(q.id || idx)}" value="${esc(opt)}"
                  ${this.answers[q.id || idx] === opt ? 'checked' : ''} />
                <span>${esc(opt)}</span>
              </label>`
            )
            .join('');

          return `
            <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#fff;margin-bottom:14px;">
              <div style="font-weight:600;font-size:14.5px;margin-bottom:10px;">${idx + 1}. ${esc(q.prompt)}</div>
              <div style="display:flex;flex-direction:column;gap:8px;">${opts}</div>
            </div>`;
        })
        .join('');

      this.container.innerHTML = `
        <form class="eh-quiz-runner">
          <h3 style="margin:0 0 14px;font-size:19px;">${esc(this.quiz.title || 'Assessment')}</h3>
          ${qHtml || '<p>No questions in this assessment.</p>'}
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" style="padding:10px 20px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;">
              Submit Assessment
            </button>
          </div>
        </form>
      `;

      const form = this.container.querySelector('.eh-quiz-runner');
      form.addEventListener('change', (e) => {
        if (e.target && e.target.type === 'radio') {
          const key = e.target.name.replace('eh-q-', '');
          this.answers[key] = e.target.value;
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.onSubmit(Object.assign({}, this.answers));
      });
    }
  }

  global.EHQuizRunner = QuizRunner;
})(window);
