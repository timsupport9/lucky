/**
 * ExpertHub Consolidated Frontend UI Loader & View Registry (Updated)
 * Dynamically injects all added component & dashboard scripts in safe order
 * and exposes window.EHAddedViews for route/dashboard mounting.
 */
(function (global) {
  'use strict';

  const SCRIPT_PATHS = [
    // Batch 3 public pages
    '/js/public/pages/verify-certificate.js',
    '/js/public/pages/status.js',
    '/js/public/pages/pricing.js',
    '/js/public/pages/legal.js',

    // Batches 5–7 & Phases 7–42 shared components
    '/js/components/calendar-sync-modal.js',
    '/js/components/session-timer.js',
    '/js/components/qr-badge.js',
    '/js/components/quiz-runner.js',
    '/js/components/rating-widget.js',
    '/js/components/session-manager.js',
    '/js/components/cookie-consent.js',
    '/js/components/chat-drawer.js',
    '/js/components/kpi-card.js',
    '/js/components/event-rsvp-card.js',
    '/js/components/slot-picker.js',
    '/js/components/nps-widget.js',

    // Learner dashboard additions
    '/dashboards/user/notifications.js',
    '/dashboards/user/invoices.js',
    '/dashboards/user/settings.js',
    '/dashboards/user/bookmarks.js',
    '/dashboards/user/activity-log.js',
    '/dashboards/user/help-center.js',
    '/dashboards/user/study-planner.js',
    '/dashboards/user/mentorship-milestones.js',
    '/dashboards/user/privacy-data.js',
    '/dashboards/user/referrals.js',
    '/dashboards/user/portfolio.js',
    '/dashboards/user/learning-paths.js',
    '/dashboards/user/study-groups.js',
    '/dashboards/user/assignments.js',

    // Expert dashboard additions
    '/dashboards/expert/notifications.js',
    '/dashboards/expert/invoices.js',
    '/dashboards/expert/settings.js',
    '/dashboards/expert/activity-log.js',
    '/dashboards/expert/help-center.js',
    '/dashboards/expert/payout-methods.js',
    '/dashboards/expert/assessment-builder.js',
    '/dashboards/expert/client-notes.js',

    // Institution dashboard additions
    '/js/dashboards/institution/admissions.js',
    '/js/dashboards/institution/billing.js',
    '/js/dashboards/institution/transcripts.js',
    '/js/dashboards/institution/cohorts-analytics.js',
    '/js/dashboards/institution/onboarding.js',

    // Admin dashboard additions
    '/js/dashboards/admin/audit-logs.js',
    '/js/dashboards/admin/feature-flags.js',
    '/js/dashboards/admin/announcements-manager.js',
    '/js/dashboards/admin/moderation-queue.js',
    '/js/dashboards/admin/api-keys.js'
  ];

  function loadScriptSequential(src) {
    return new Promise((resolve) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        return resolve({ src, loaded: true, skipped: true });
      }
      const el = document.createElement('script');
      el.src = src;
      el.async = false;
      el.onload = () => resolve({ src, loaded: true });
      el.onerror = () => resolve({ src, loaded: false });
      document.body.appendChild(el);
    });
  }

  async function loadAllAddedViews() {
    const results = [];
    for (const src of SCRIPT_PATHS) {
      results.push(await loadScriptSequential(src));
    }
    if (global.EHCookieConsent && typeof global.EHCookieConsent.mountIfNeeded === 'function') {
      global.EHCookieConsent.mountIfNeeded();
    }
    return results;
  }

  const registry = {
    // Public pages
    'verify-certificate': () => global.EHVerifyCertificatePage,
    'status': () => global.EHStatusPage,
    'pricing': () => global.EHPricingPage,
    'legal': () => global.EHLegalPage,

    // Shared components
    'calendar-sync-modal': () => global.EHCalendarSyncModal,
    'session-timer': () => global.EHSessionTimer,
    'qr-badge': () => global.EHQRBadge,
    'quiz-runner': () => global.EHQuizRunner,
    'rating-widget': () => global.EHRatingWidget,
    'session-manager': () => global.EHSessionManagerView,
    'cookie-consent': () => global.EHCookieConsent,
    'chat-drawer': () => global.EHChatDrawer,
    'kpi-card': () => global.EHKPICard,
    'event-rsvp-card': () => global.EHEventRsvpCard,
    'slot-picker': () => global.EHSlotPicker,
    'nps-widget': () => global.EHNPSWidget,

    // User views
    'user-notifications': () => global.EHUserNotificationsView,
    'user-invoices': () => global.EHUserInvoicesView,
    'user-settings': () => global.EHUserSettingsView,
    'user-bookmarks': () => global.EHUserBookmarksView,
    'user-activity-log': () => global.EHUserActivityLogView,
    'user-help-center': () => global.EHUserHelpCenterView,
    'user-study-planner': () => global.EHStudyPlannerView,
    'user-mentorship-milestones': () => global.EHMentorshipMilestonesView,
    'user-privacy-data': () => global.EHUserPrivacyDataView,
    'user-referrals': () => global.EHUserReferralsView,
    'user-portfolio': () => global.EHUserPortfolioView,
    'user-learning-paths': () => global.EHUserLearningPathsView,
    'user-study-groups': () => global.EHUserStudyGroupsView,
    'user-assignments': () => global.EHUserAssignmentsView,

    // Expert views
    'expert-notifications': () => global.EHExpertNotificationsView,
    'expert-invoices': () => global.EHExpertInvoicesView,
    'expert-settings': () => global.EHExpertSettingsView,
    'expert-activity-log': () => global.EHExpertActivityLogView,
    'expert-help-center': () => global.EHExpertHelpCenterView,
    'expert-payout-methods': () => global.EHExpertPayoutMethodsView,
    'expert-assessment-builder': () => global.EHAssessmentBuilderView,
    'expert-client-notes': () => global.EHExpertClientNotesView,

    // Institution views
    'institution-admissions': () => global.EHInstitutionAdmissionsView,
    'institution-billing': () => global.EHInstitutionBillingView,
    'institution-transcripts': () => global.EHInstitutionTranscriptsView,
    'institution-cohorts-analytics': () => global.EHInstitutionCohortsAnalyticsView,
    'institution-onboarding': () => global.EHInstitutionOnboardingView,

    // Admin views
    'admin-audit-logs': () => global.EHAdminAuditLogsView,
    'admin-feature-flags': () => global.EHAdminFeatureFlagsView,
    'admin-announcements-manager': () => global.EHAdminAnnouncementsManager,
    'admin-moderation-queue': () => global.EHAdminModerationQueueView,
    'admin-api-keys': () => global.EHAdminApiKeysView
  };

  global.EHAddedViews = {
    scripts: SCRIPT_PATHS.slice(),
    loadAll: loadAllAddedViews,
    get(key) {
      const resolver = registry[key];
      return typeof resolver === 'function' ? resolver() : null;
    },
    render(key, container, ...args) {
      const view = this.get(key);
      if (view && typeof view.render === 'function') {
        return view.render(container, ...args);
      }
      return null;
    }
  };
})(window);
