/**
 * ExpertHub Institution Admissions Queue (public/js/dashboards/institution/admissions.js)
 * Reviews incoming trainee applications and allocates cohort seats.
 */
(function (global) {
  'use strict';

  const InstitutionAdmissionsView = {
    render(container, applicants = [], onDecision = null) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      target.innerHTML = `
        <div class="eh-dash-section">
          <h2 style="margin:0 0 16px;font-size:20px;">Trainee Admissions & Seat Allocation</h2>
          <div id="eh-inst-admissions-table"></div>
        </div>
      `;

      if (global.EHDataTable) {
        const dt = new global.EHDataTable(target.querySelector('#eh-inst-admissions-table'), {
          selectable: true,
          columns: [
            { key: 'applicantName', label: 'Applicant' },
            { key: 'email', label: 'Email' },
            { key: 'programmeTitle', label: 'Programme' },
            { key: 'status', label: 'Status' },
            {
              key: 'id',
              label: 'Actions',
              sortable: false,
              render: (_val, row) => `
                <button type="button" data-adm-action="approve" data-adm-id="${row.id}" style="padding:4px 8px;border-radius:6px;border:none;background:#16a34a;color:#fff;cursor:pointer;font-size:12px;margin-right:4px;">Admit</button>
                <button type="button" data-adm-action="reject" data-adm-id="${row.id}" style="padding:4px 8px;border-radius:6px;border:none;background:#dc2626;color:#fff;cursor:pointer;font-size:12px;">Decline</button>
              `
            }
          ],
          rows: applicants,
          exportFilename: 'experthub-admissions.csv',
          emptyOptions: {
            icon: '🎓',
            title: 'No Pending Applications',
            description: 'Incoming trainee admissions applications will appear here for review.'
          }
        });
        dt.render();
      }

      target.addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-adm-action]');
        if (!btn) return;
        const action = btn.dataset.admAction;
        const id = btn.dataset.admId;
        const ok = global.EHConfirm
          ? await global.EHConfirm.ask({
              title: action === 'approve' ? 'Admit Applicant' : 'Decline Applicant',
              message: `Confirm ${action} decision for applicant #${id}?`,
              variant: action === 'reject' ? 'danger' : 'info'
            })
          : true;
        if (ok && typeof onDecision === 'function') {
          onDecision(id, action);
        }
      });
    }
  };

  global.EHInstitutionAdmissionsView = InstitutionAdmissionsView;
})(window);
