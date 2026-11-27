/**
 * ExpertHub Institution Trainee Transcripts (public/js/dashboards/institution/transcripts.js)
 */
(function (global) {
  'use strict';

  const InstitutionTranscriptsView = {
    render(container, records = []) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
            <h2 style="margin:0;font-size:20px;">Official Trainee Transcripts</h2>
            <button type="button" onclick="window.print()" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-size:13px;font-weight:600;">
              Print Transcripts
            </button>
          </div>
          <div id="eh-inst-transcripts-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-inst-transcripts-table'), {
          columns: [
            { key: 'traineeName', label: 'Trainee' },
            { key: 'cohortName', label: 'Cohort' },
            { key: 'programmeTitle', label: 'Programme' },
            { key: 'scorePct', label: 'Score (%)' },
            { key: 'status', label: 'Standing' }
          ],
          rows: records,
          exportFilename: 'experthub-institution-transcripts.csv',
          emptyOptions: {
            icon: '📜',
            title: 'No Transcript Records',
            description: 'Completed programme modules and graded assessments will populate transcripts here.'
          }
        });
        dt.render();
      }
    }
  };

  global.EHInstitutionTranscriptsView = InstitutionTranscriptsView;
})(window);
