/* ============================================================
   ExpertHub 2.0 — Unified Dashboard Module & State Bridge
   Connects all 270+ User, Expert, Admin & Institution modules
   to their /api/* and /api/v1/* data endpoints.
   ============================================================ */
(function (global) {
  'use strict';

  const V1_TAB_ENDPOINTS = {
    'virtual-labs':           { endpoint: '/api/v1/virtual-laboratories', key: 'virtualLabs' },
    'adaptive-learning':      { endpoint: '/api/v1/recommendation-feedback', key: 'adaptiveRecommendations' },
    'exam-preparation':       { endpoint: '/api/v1/examination-integrity', key: 'examPrep' },
    'mock-examinations':      { endpoint: '/api/v1/examination-integrity', key: 'mockExams' },
    'offline-sync-center':    { endpoint: '/api/v1/offline-engine', key: 'offlineSyncState' },
    'loyalty-rewards':        { endpoint: '/api/v1/loyalty-programmes', key: 'loyaltyRewards' },
    'gift-cards':             { endpoint: '/api/v1/gift-cards', key: 'giftCards' },
    'subscriptions':          { endpoint: '/api/v1/subscriptions-billing', key: 'subscriptions' },

    'service-package-manager':   { endpoint: '/api/v1/service-packages', key: 'servicePackages' },
    'digital-products-manager':  { endpoint: '/api/v1/digital-products', key: 'digitalProducts' },
    'contract-management':       { endpoint: '/api/v1/service-contracts', key: 'serviceContracts' },
    'resource-licensing-manager':{ endpoint: '/api/v1/resource-licensing', key: 'resourceLicenses' },
    'ip-and-content-rights':     { endpoint: '/api/v1/intellectual-property', key: 'ipAssets' },
    'expense-tracker':           { endpoint: '/api/v1/expense-management', key: 'expertExpenses' },
    'tax-documents':             { endpoint: '/api/v1/tax-compliance', key: 'taxCompliance' },

    'digital-trust-console':     { endpoint: '/api/v1/digital-trust', key: 'digitalTrust' },
    'incident-command':          { endpoint: '/api/v1/incident-management', key: 'incidents' },
    'vulnerability-management':  { endpoint: '/api/v1/vulnerability-management', key: 'vulnerabilities' },
    'platform-configuration':    { endpoint: '/api/v1/platform-configuration', key: 'platformConfig' },
    'multi-region-control':      { endpoint: '/api/v1/multi-region', key: 'regions' },
    'infrastructure-costs':      { endpoint: '/api/v1/infrastructure-costs', key: 'infraCosts' },
    'data-quality-console':      { endpoint: '/api/v1/data-quality', key: 'dataQuality' },
    'chargeback-management':     { endpoint: '/api/v1/chargebacks', key: 'chargebacks' },
    'commission-management':     { endpoint: '/api/v1/commission-management', key: 'commissions' },
    'tax-management':            { endpoint: '/api/v1/tax-compliance', key: 'adminTaxes' },
    'accounting-management':     { endpoint: '/api/v1/financial-statements', key: 'financialStatements' },
    'ai-governance':             { endpoint: '/api/v1/rules-engine', key: 'aiGovernanceRules' },
    'developer-portal-admin':    { endpoint: '/api/v1/developer-platform', key: 'devPlatform' },

    'timetable-optimizer':       { endpoint: '/api/v1/timetable-optimization', key: 'optimizedTimetable' },
    'exam-proctoring':           { endpoint: '/api/v1/examination-integrity', key: 'examProctoring' },
    'organization-hierarchy':    { endpoint: '/api/v1/organizations', key: 'orgHierarchy' },
    'school-procurement':        { endpoint: '/api/v1/procurement', key: 'schoolProcurement' },
    'student-information-system':{ endpoint: '/api/institution/student-information-system', key: 'sisRecords' },
    'school-fees-management':    { endpoint: '/api/institution/school-fees-management', key: 'schoolFees' },
    'scholarship-management':    { endpoint: '/api/institution/scholarship-management', key: 'scholarships' },
    'hostel-management':         { endpoint: '/api/institution/hostel-management', key: 'hostels' },
    'transport-management':      { endpoint: '/api/institution/transport-management', key: 'transport' },
    'library-management':        { endpoint: '/api/institution/library-management', key: 'library' },
    'inventory-management':      { endpoint: '/api/institution/inventory-management', key: 'inventory' },
    'asset-maintenance':         { endpoint: '/api/institution/asset-maintenance', key: 'assetMaintenance' },
    'attendance-automation':     { endpoint: '/api/institution/attendance-automation', key: 'attendanceRecords' },
    'examination-management':    { endpoint: '/api/institution/examination-management', key: 'examSchedules' },
    'examination-moderation':    { endpoint: '/api/institution/examination-moderation', key: 'examModerations' },
    'question-paper-management': { endpoint: '/api/institution/question-paper-management', key: 'questionPapers' },
    'academic-intervention':     { endpoint: '/api/institution/academic-intervention', key: 'interventions' },
    'competency-tracking':       { endpoint: '/api/institution/competency-tracking', key: 'competencies' },
    'curriculum-mapping':        { endpoint: '/api/institution/curriculum-mapping', key: 'curriculumMap' },
    'graduate-tracking':         { endpoint: '/api/institution/graduate-tracking', key: 'graduates' },
    'parent-portal-management':  { endpoint: '/api/institution/parent-portal-management', key: 'parentPortal' },
    'timetable-management':      { endpoint: '/api/institution/timetable-management', key: 'timetables' },
  };

  async function hydrateTab(tab) {
    const spec = V1_TAB_ENDPOINTS[tab];
    if (!spec || typeof apiCall !== 'function') return;
    try {
      const res = await apiCall(spec.endpoint);
      const records = res?.items || res?.data || res?.records || res || [];
      S[spec.key] = records;
      if (global.ExpertHubUser?.state) {
        global.ExpertHubUser.state[spec.key] = records;
      }
    } catch (_) {
      S[spec.key] = S[spec.key] || [];
    }
  }

  global.hydrateUserTab        = hydrateTab;
  global.hydrateExpertTab      = hydrateTab;
  global.hydrateAdminTab       = hydrateTab;
  global.hydrateInstitutionTab = hydrateTab;

  function bridgeExpertHubModules() {
    const mods = global.ExpertHubModules || {};
    Object.keys(mods).forEach(modKey => {
      const slug = modKey
        .replace(/Module$/, '')
        .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
        .toLowerCase();

      if (global.AdminDash && !global.AdminDash.modules[slug] && slug.includes('console')) {
        global.AdminDash.reg(slug, {
          nav: { label: slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), icon: 'fa-shield-halved' },
          render: () => `<div id="eh-mount-${slug}" class="card"><p class="text-muted">Loading ${slug}…</p></div>`,
        });
      }
    });
  }

  window.addEventListener('online', async () => {
    try {
      const raw = localStorage.getItem('eh_offline_sync_queue');
      const ops = raw ? JSON.parse(raw) : [];
      if (ops.length && typeof apiCall === 'function') {
        await apiCall('/api/v1/offline-engine/sync', 'POST', { operations: ops });
        localStorage.removeItem('eh_offline_sync_queue');
        if (typeof showToast === 'function') showToast(`Synced ${ops.length} offline changes`, 'success');
      }
    } catch (_) {}
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bridgeExpertHubModules);
  } else {
    bridgeExpertHubModules();
  }
})(window);
