'use strict';

/**
 * S3CompatibleStorageAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class S3CompatibleStorageAdapter {
  constructor(config = {}) {
    this.providerCode = 'S3_STORAGE';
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
      configured: Boolean(process.env.S3_BUCKET || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { S3CompatibleStorageAdapter };
