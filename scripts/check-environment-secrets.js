#!/usr/bin/env node
'use strict';

const DISALLOWED = new Set([
  '', 'changeme', 'change-me', 'secret', 'password', '123456',
  'default', 'demo', 'test', 'experthub-local', 'replace_me', 'your-secret-here'
]);

function validateEnvironment(env = process.env) {
  const required = ['NODE_ENV', 'PORT', 'DATABASE_URL', 'JWT_SECRET', 'SESSION_SECRET'];
  const secrets = ['JWT_SECRET', 'SESSION_SECRET', 'WEBHOOK_SECRET', 'ENCRYPTION_KEY'];
  const errors = [];

  for (const key of required) {
    if (!env[key] || String(env[key]).trim() === '') {
      errors.push(`Missing required environment variable: ${key}`);
    }
  }
  for (const key of secrets) {
    const val = env[key];
    if (val !== undefined && String(val).trim() !== '') {
      const norm = String(val).trim().toLowerCase();
      if (DISALLOWED.has(norm) || norm.length < 24) {
        errors.push(`Insecure secret value for ${key}: must be >= 24 chars and non-placeholder`);
      }
    }
  }
  if (env.NODE_ENV === 'production' && env.ALLOW_DEMO_MODE === 'true') {
    errors.push('ALLOW_DEMO_MODE cannot be enabled in production');
  }
  return { ok: errors.length === 0, errors, checkedAt: new Date().toISOString() };
}

if (require.main === module) {
  const res = validateEnvironment(process.env);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.ok ? 0 : 1);
}

module.exports = { validateEnvironment };
