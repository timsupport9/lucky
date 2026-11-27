'use strict';

const logger = require('../lib/logger');

function validateEnv({ strict = process.env.NODE_ENV === 'production' } = {}) {
  const errors = [];
  const warnings = [];

  const port = Number(process.env.PORT || 3000);
  if (Number.isNaN(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a valid TCP port number (1-65535)');
  }

  const demoMode = process.env.DEMO_MODE === 'true';
  if (!demoMode && !process.env.DATABASE_URL && !process.env.DB_HOST) {
    const msg = 'Neither DATABASE_URL nor DB_HOST is set while DEMO_MODE is not true';
    if (strict) errors.push(msg);
    else warnings.push(msg);
  }

  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24) {
    const msg = 'JWT_SECRET is missing or shorter than 24 characters';
    if (strict) errors.push(msg);
    else warnings.push(msg);
  }

  warnings.forEach((w) => logger.warn('env_validation_warning', { detail: w }));

  if (errors.length > 0) {
    errors.forEach((e) => logger.error('env_validation_error', { detail: e }));
    throw new Error(`Startup environment validation failed:\n - ${errors.join('\n - ')}`);
  }

  logger.info('env_validated', { nodeEnv: process.env.NODE_ENV || 'development', demoMode });
  return true;
}

module.exports = { validateEnv };
