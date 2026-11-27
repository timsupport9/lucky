'use strict';

const ROLE_CAPABILITIES = Object.freeze({
  user: [
    'read:own_profile',
    'write:own_profile',
    'read:courses',
    'submit:assessments',
    'book:consultations',
    'manage:own_portfolio',
    'manage:own_referrals'
  ],
  expert: [
    'read:own_profile',
    'write:own_profile',
    'read:courses',
    'manage:assessments',
    'manage:consultations',
    'manage:payout_methods',
    'request:payouts'
  ],
  institution_admin: [
    'read:own_profile',
    'write:own_profile',
    'manage:institution_branding',
    'manage:institution_cohorts',
    'read:institution_reports'
  ],
  finance: [
    'read:own_profile',
    'read:financial_reports',
    'approve:payouts'
  ],
  staff: [
    'read:own_profile',
    'manage:support_tickets',
    'manage:moderation_flags'
  ],
  admin: ['*']
});

function getRoleCapabilities(role) {
  const key = String(role || 'user').trim().toLowerCase();
  const caps = ROLE_CAPABILITIES[key] || ROLE_CAPABILITIES.user;
  return caps.slice();
}

function roleCan(role, capability) {
  const caps = getRoleCapabilities(role);
  if (caps.includes('*')) return true;
  return caps.includes(String(capability || '').trim());
}

module.exports = { ROLE_CAPABILITIES, getRoleCapabilities, roleCan };
