'use strict';

const { AuthenticationError, ForbiddenError } = require('./errors');

const ROLE_CAPABILITIES = {
  user: new Set([
    'course:enroll',
    'course:progress',
    'consultation:book',
    'consultation:cancel_own',
    'wallet:read_own',
    'wallet:topup',
    'review:create',
    'profile:update_own'
  ]),
  expert: new Set([
    'course:create',
    'course:edit_own',
    'course:publish_own',
    'consultation:manage_own',
    'availability:manage_own',
    'earnings:read_own',
    'payout:request_own',
    'proposal:manage_own',
    'profile:update_own'
  ]),
  institution_admin: new Set([
    'institution:manage_own',
    'cohort:manage_own',
    'trainee:manage_own',
    'programme:manage_own',
    'report:export_own',
    'compliance:read_own',
    'billing:manage_own'
  ]),
  admin: new Set(['*']),
  super_admin: new Set(['*'])
};

function getUserRoles(user) {
  if (!user) return [];
  const roles = new Set();
  if (user.role) roles.add(String(user.role).toLowerCase());
  if (Array.isArray(user.roles)) {
    user.roles.forEach((r) => roles.add(String(r).toLowerCase()));
  }
  return Array.from(roles);
}

function hasRole(user, allowedRoles) {
  const userRoles = getUserRoles(user);
  if (userRoles.includes('super_admin') || userRoles.includes('admin')) return true;
  const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  return list.some((r) => userRoles.includes(String(r).toLowerCase()));
}

function hasCapability(user, capability) {
  const roles = getUserRoles(user);
  for (const role of roles) {
    const caps = ROLE_CAPABILITIES[role];
    if (!caps) continue;
    if (caps.has('*') || caps.has(capability)) return true;
  }
  return false;
}

function isResourceOwner(user, resource, ownerField = 'user_id') {
  if (!user || !resource) return false;
  if (hasRole(user, ['admin', 'super_admin'])) return true;
  const ownerId = resource[ownerField] !== undefined ? resource[ownerField] : resource.userId;
  return ownerId !== undefined && String(ownerId) === String(user.id);
}

function canAccessConsultation(user, consultation) {
  if (!user || !consultation) return false;
  if (hasRole(user, ['admin', 'super_admin'])) return true;
  const uid = String(user.id);
  return (
    String(consultation.user_id || consultation.client_id) === uid ||
    String(consultation.expert_id) === uid
  );
}

function canManageInstitution(user, institutionId) {
  if (!user || !institutionId) return false;
  if (hasRole(user, ['admin', 'super_admin'])) return true;
  const userInstId = user.institution_id || user.institutionId;
  return (
    hasRole(user, ['institution_admin', 'institution']) &&
    userInstId !== undefined &&
    String(userInstId) === String(institutionId)
  );
}

function requireAuth(req, _res, next) {
  if (!req.user || !req.user.id) {
    return next(new AuthenticationError('Authentication required'));
  }
  return next();
}

function requireRole(allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !req.user.id) {
      return next(new AuthenticationError('Authentication required'));
    }
    if (!hasRole(req.user, allowedRoles)) {
      return next(new ForbiddenError('Insufficient role permissions'));
    }
    return next();
  };
}

function requireCapability(capability) {
  return (req, _res, next) => {
    if (!req.user || !req.user.id) {
      return next(new AuthenticationError('Authentication required'));
    }
    if (!hasCapability(req.user, capability)) {
      return next(new ForbiddenError(`Missing required capability: ${capability}`));
    }
    return next();
  };
}

module.exports = {
  ROLE_CAPABILITIES,
  getUserRoles,
  hasRole,
  hasCapability,
  isResourceOwner,
  canAccessConsultation,
  canManageInstitution,
  requireAuth,
  requireRole,
  requireCapability
};
