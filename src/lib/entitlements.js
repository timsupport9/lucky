'use strict';

const PLAN_ENTITLEMENTS = Object.freeze({
  free: {
    plan: 'free',
    maxActiveCourses: 2,
    maxConsultationsPerMonth: 1,
    apiKeysLimit: 0,
    customBranding: false,
    prioritySupport: false
  },
  learner_pro: {
    plan: 'learner_pro',
    maxActiveCourses: 25,
    maxConsultationsPerMonth: 10,
    apiKeysLimit: 2,
    customBranding: false,
    prioritySupport: true
  },
  expert_pro: {
    plan: 'expert_pro',
    maxActiveCourses: 100,
    maxConsultationsPerMonth: 250,
    apiKeysLimit: 10,
    customBranding: false,
    prioritySupport: true
  },
  institution_enterprise: {
    plan: 'institution_enterprise',
    maxActiveCourses: 10000,
    maxConsultationsPerMonth: 10000,
    apiKeysLimit: 100,
    customBranding: true,
    prioritySupport: true
  }
});

function getEntitlements(planKey) {
  const key = String(planKey || 'free').trim().toLowerCase();
  return Object.assign({}, PLAN_ENTITLEMENTS[key] || PLAN_ENTITLEMENTS.free);
}

function hasEntitlement(planKey, featureKey) {
  const ent = getEntitlements(planKey);
  const val = ent[featureKey];
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val > 0;
  return Boolean(val);
}

module.exports = { PLAN_ENTITLEMENTS, getEntitlements, hasEntitlement };
