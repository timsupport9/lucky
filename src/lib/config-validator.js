'use strict';

function validateRuntimeConfig(env = process.env) {
  const errors = [];
  const warnings = [];
  const nodeEnv = String(env.NODE_ENV || 'development').trim().toLowerCase();
  const port = Number(env.PORT || 3000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push(`Invalid PORT value: ${env.PORT}`);
  }

  const secret = String(env.JWT_SECRET || '').trim();
  if (!secret || secret === 'change-me-in-production-use-long-random-secret') {
    if (nodeEnv === 'production') {
      errors.push('JWT_SECRET must be set to a strong non-default secret in production');
    } else {
      warnings.push('Using default or unset JWT_SECRET in non-production environment');
    }
  } else if (secret.length < 24 && nodeEnv === 'production') {
    warnings.push('JWT_SECRET is shorter than 24 characters in production');
  }

  const demoMode = String(env.DEMO_MODE || 'true').trim().toLowerCase() === 'true';
  if (!demoMode && !env.DB_HOST && !env.DATABASE_URL) {
    warnings.push('DEMO_MODE is false but neither DB_HOST nor DATABASE_URL is configured');
  }

  return {
    ok: errors.length === 0,
    environment: nodeEnv,
    port,
    errors,
    warnings
  };
}

module.exports = { validateRuntimeConfig };
