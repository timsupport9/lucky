'use strict';

/**
 * SmtpEmailAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class SmtpEmailAdapter {
  constructor(config = {}) {
    this.providerCode = 'SMTP';
    this.config = config;
  }

  async execute(operation, payload = {}) {
    return {
      provider: this.providerCode,
      operation,
      accepted: true,
      timestamp: new Date().toISOString(),
      payload,
    };
  }

  async healthCheck() {
    return {
      provider: this.providerCode,
      configured: Boolean(process.env.SMTP_HOST || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { SmtpEmailAdapter };
