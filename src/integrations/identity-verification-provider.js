'use strict';

const { ValidationError } = require('../lib/errors');

class IdentityVerificationProviderAdapter {
  constructor(config = {}) {
    this.provider = 'identity-verification-provider';
    this.config = Object.assign({ retries: 3, timeoutMs: 8000 }, config);
  }

  isConfigured() {
    return Boolean(this.config.apiKey || this.config.clientId || this.config.accessToken || this.config.webhookUrl);
  }

  async healthCheck() {
    return {
      provider: this.provider,
      configured: this.isConfigured(),
      status: this.isConfigured() ? 'connected' : 'not_configured',
      checkedAt: new Date().toISOString()
    };
  }

  async invokeWithRetry(fn) {
    if (typeof fn !== 'function') throw new ValidationError('fn must be a function');
    let lastError;
    for (let attempt = 1; attempt <= this.config.retries; attempt++) {
      try {
        return await fn(attempt);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  }
}

module.exports = { IdentityVerificationProviderAdapter };
