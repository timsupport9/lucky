'use strict';

/**
 * JitsiVideoAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class JitsiVideoAdapter {
  constructor(config = {}) {
    this.providerCode = 'JITSI';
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
      configured: Boolean(process.env.JITSI_DOMAIN || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { JitsiVideoAdapter };
