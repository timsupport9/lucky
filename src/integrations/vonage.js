'use strict';

/**
 * VonageAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class VonageAdapter {
  constructor(config = {}) {
    this.providerCode = 'VONAGE';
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
      configured: Boolean(process.env.VONAGE_API_KEY || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { VonageAdapter };
