'use strict';

/**
 * TwilioAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class TwilioAdapter {
  constructor(config = {}) {
    this.providerCode = 'TWILIO';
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
      configured: Boolean(process.env.TWILIO_ACCOUNT_SID || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { TwilioAdapter };
