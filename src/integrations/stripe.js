'use strict';

/**
 * StripeAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class StripeAdapter {
  constructor(config = {}) {
    this.providerCode = 'STRIPE';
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
      configured: Boolean(process.env.STRIPE_SECRET_KEY || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { StripeAdapter };
