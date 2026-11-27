/**
 * ExpertHub Smart Expert Matching & Saved Search Alerts Component
 */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const EHSmartExpertMatcher = {
    render(container) {
      if (!container) return;
      container.innerHTML = `
        <div class="eh-card" style="padding:1.25rem;border:1px solid #e2e8f0;border-radius:10px;">
          <h3 style="margin-top:0;">Smart Expert Matching</h3>
          <input id="eh-match-skills" type="text" placeholder="Skills (e.g. cloud, fintech, data)" style="width:40%;" />
          <input id="eh-match-budget" type="number" placeholder="Max Budget (KES)" style="width:25%;" />
          <button id="eh-match-btn" class="eh-btn eh-btn-primary">Find Matches</button>
          <div id="eh-match-results" style="margin-top:1rem;"></div>
        </div>
      `;

      container.querySelector('#eh-match-btn').addEventListener('click', async () => {
        const skills = container.querySelector('#eh-match-skills').value.split(',').map((s) => s.trim()).filter(Boolean);
        const maxBudgetVal = container.querySelector('#eh-match-budget').value;
        const res = await fetch('/api/marketplace-matching/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            skills,
            maxBudget: maxBudgetVal ? Number(maxBudgetVal) : null
          })
        });
        const data = await res.json();
        const list = data.matches || [];
        container.querySelector('#eh-match-results').innerHTML = list.length
          ? list
              .map(
                (m) => `
              <div style="padding:0.6rem;border-bottom:1px solid #e2e8f0;">
                <strong>${esc(m.expert.displayName)}</strong> — Score: <strong>${esc(m.matchScore)}</strong><br/>
                <small>${esc(m.reasons.join(' · '))}</small>
              </div>`
              )
              .join('')
          : '<p>No matching experts found.</p>';
      });
    }
  };

  global.EHSmartExpertMatcher = EHSmartExpertMatcher;
})(window);
