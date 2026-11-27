/**
 * ExpertHub NPS & Satisfaction Widget Component (public/js/components/nps-widget.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const NPSWidget = {
    render(container, options = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const prompt = options.prompt || 'How likely are you to recommend ExpertHub to a colleague? (0–10)';
      const onSubmit = typeof options.onSubmit === 'function' ? options.onSubmit : null;
      let selectedScore = options.initialScore !== undefined ? Number(options.initialScore) : null;

      const buttons = Array.from({ length: 11 }, (_, n) => {
        const active = selectedScore === n;
        return `<button type="button" data-nps-score="${n}"
          style="width:32px;height:32px;border-radius:8px;border:1px solid ${active ? '#1e3a8a' : '#cbd5e1'};background:${active ? '#1e3a8a' : '#fff'};color:${active ? '#fff' : '#0f172a'};font-weight:700;cursor:pointer;font-size:12.5px;">
          ${n}
        </button>`;
      }).join('');

      target.innerHTML = `
        <div class="eh-nps-widget" style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;background:#fff;max-width:460px;">
          <div style="font-weight:700;font-size:14px;color:#0f172a;margin-bottom:10px;">${esc(prompt)}</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">${buttons}</div>
          <div style="display:flex;gap:8px;">
            <input type="text" id="eh-nps-comment" placeholder="Optional feedback..."
              style="flex:1;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;" />
            <button type="button" id="eh-nps-submit" style="padding:7px 14px;border-radius:8px;border:none;background:#0f766e;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
              Send
            </button>
          </div>
        </div>
      `;

      target.querySelectorAll('[data-nps-score]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextScore = Number(btn.dataset.npsScore);
          const commentVal = target.querySelector('#eh-nps-comment')?.value || '';
          this.render(target, Object.assign({}, options, { initialScore: nextScore }));
          const inp = target.querySelector('#eh-nps-comment');
          if (inp) inp.value = commentVal;
        });
      });

      target.querySelector('#eh-nps-submit').addEventListener('click', async () => {
        if (selectedScore === null) {
          if (global.EHToast) global.EHToast.warn('Please select a score from 0 to 10');
          return;
        }
        const comment = String(target.querySelector('#eh-nps-comment')?.value || '').trim();
        if (onSubmit) await onSubmit({ score: selectedScore, comment });
        if (global.EHToast) global.EHToast.success('Thank you for your feedback');
      });
    }
  };

  global.EHNPSWidget = NPSWidget;
})(window);
