'use strict';

/**
 * PayPalAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class PayPalAdapter {
  constructor(config = {}) {
    this.providerCode = 'PAYPAL';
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
      configured: Boolean(process.env.PAYPAL_CLIENT_ID || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { PayPalAdapter };
