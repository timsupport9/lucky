'use strict';

/**
 * CloudinaryStorageAdapter
 * Ported from ExpertHub-Harmonised-Monorepo integrations layer.
 */
class CloudinaryStorageAdapter {
  constructor(config = {}) {
    this.providerCode = 'CLOUDINARY';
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
      configured: Boolean(process.env.CLOUDINARY_URL || Object.keys(this.config).length > 0),
    };
  }
}

module.exports = { CloudinaryStorageAdapter };
