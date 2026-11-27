/**
 * ExpertHub Role-Aware Onboarding Walkthrough (components/onboarding-tour.js)
 * Interactive step-by-step guided tour tailored per user role with completion persistence.
 */
(function (global) {
  'use strict';

  const ROLE_STEPS = {
    user: [
      { title: 'Welcome to ExpertHub', text: 'Track active courses, upcoming consultations, and learning milestones from your overview.' },
      { title: 'Book Verified Experts', text: 'Browse domain specialists, filter by availability, and schedule 1-on-1 sessions.' },
      { title: 'Wallet & Receipts', text: 'Top up your balance, track transactions, and download official PDF invoices anytime.' }
    ],
    expert: [
      { title: 'Expert Practice Hub', text: 'Manage your consultation schedule, courses, proposals, and client relationships in one workspace.' },
      { title: 'Smart Availability', text: 'Configure recurring weekly slots, buffer times, and timezone preferences to prevent double-bookings.' },
      { title: 'Earnings & Payouts', text: 'Monitor cleared earnings, platform fee breakdowns, and request withdrawals.' }
    ],
    institution: [
      { title: 'Institution Command Center', text: 'Enroll trainee cohorts, assign learning programmes, and monitor completion compliance.' },
      { title: 'Audit & Proctoring', text: 'Review assessment integrity logs and export accreditation-ready compliance reports.' }
    ],
    admin: [
      { title: 'Platform Governance', text: 'Verify expert credentials, oversee institutions, arbitrate disputes, and audit platform activity.' }
    ]
  };

  class OnboardingTour {
    constructor() {
      this.role = 'user';
      this.stepIndex = 0;
      this.overlay = null;
    }

    start(role = 'user', options = { force: false }) {
      this.role = ROLE_STEPS[role] ? role : 'user';
      const storageKey = `eh_tour_completed_${this.role}`;
      if (!options.force && localStorage.getItem(storageKey) === '1') {
        return;
      }
      this.stepIndex = 0;
      this._renderStep();
    }

    _renderStep() {
      this._cleanup();
      const steps = ROLE_STEPS[this.role] || ROLE_STEPS.user;
      const step = steps[this.stepIndex];
      if (!step) return;

      const isLast = this.stepIndex === steps.length - 1;
      const overlay = document.createElement('div');
      overlay.id = 'eh-onboarding-overlay';
      overlay.style.cssText = `
        position:fixed;inset:0;background:rgba(15,23,42,0.65);z-index:9990;
        display:flex;align-items:center;justify-content:center;padding:16px;
      `;

      overlay.innerHTML = `
        <div role="dialog" aria-modal="true" style="
          background:#ffffff;color:#0f172a;max-width:440px;width:100%;
          border-radius:14px;padding:22px;box-shadow:0 24px 48px rgba(0,0,0,0.3);
        ">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#2563eb;margin-bottom:6px;">
            Step ${this.stepIndex + 1} of ${steps.length}
          </div>
          <h3 style="margin:0 0 8px;font-size:19px;">${step.title}</h3>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#334155;">${step.text}</p>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <button type="button" class="eh-tour-skip" style="background:none;border:none;color:#64748b;cursor:pointer;font-size:13px;">Skip Tour</button>
            <div style="display:flex;gap:8px;">
              ${this.stepIndex > 0 ? '<button type="button" class="eh-tour-prev" style="padding:7px 12px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;">Back</button>' : ''}
              <button type="button" class="eh-tour-next" style="padding:7px 16px;border-radius:6px;border:none;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;">
                ${isLast ? 'Finish' : 'Next'}
              </button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      this.overlay = overlay;

      overlay.querySelector('.eh-tour-skip').addEventListener('click', () => this.complete());
      const prev = overlay.querySelector('.eh-tour-prev');
      if (prev) prev.addEventListener('click', () => { this.stepIndex--; this._renderStep(); });
      overlay.querySelector('.eh-tour-next').addEventListener('click', () => {
        if (isLast) this.complete();
        else {
          this.stepIndex++;
          this._renderStep();
        }
      });
    }

    complete() {
      try {
        localStorage.setItem(`eh_tour_completed_${this.role}`, '1');
      } catch (_) {}
      this._cleanup();
    }

    _cleanup() {
      if (this.overlay) {
        this.overlay.remove();
        this.overlay = null;
      }
    }
  }

  global.EHOnboardingTour = new OnboardingTour();
})(window);
