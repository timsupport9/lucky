/**
 * ExpertHub Institution Cohorts Analytics (public/js/dashboards/institution/cohorts-analytics.js)
 */
(function (global) {
  'use strict';

  const InstitutionCohortsAnalyticsView = {
    render(container, cohorts = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Cohort Completion & Performance Analytics</h2>
          <div id="eh-inst-cohorts-analytics-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-inst-cohorts-analytics-table'), {
          columns: [
            { key: 'cohortName', label: 'Cohort' },
            { key: 'enrolledCount', label: 'Trainees' },
            { key: 'completionPct', label: 'Completion (%)' },
            { key: 'avgScorePct', label: 'Avg Score (%)' },
            { key: 'atRiskCount', label: 'At-Risk' }
          ],
          rows: cohorts,
          exportFilename: 'experthub-cohort-analytics.csv',
          emptyOptions: {
            icon: '📊',
            title: 'No Cohort Analytics Available',
            description: 'Cohort progress and assessment metrics will display here once trainees start learning.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHInstitutionCohortsAnalyticsView = InstitutionCohortsAnalyticsView;
})(window);
