'use strict';

/**
 * Africa's Talking SMS & USSD Adapter
 * Ported from ExpertHub/integrations/communications/africa-talking/africastalking.adapter.ts
 */
class AfricasTalkingAdapter {
  constructor(config = {}) {
    this.providerCode = 'AFRICAS_TALKING';
    this.apiKey = config.apiKey || process.env.AFRICAS_TALKING_API_KEY || '';
    this.username = config.username || process.env.AFRICAS_TALKING_USERNAME || 'sandbox';
    this.senderId = config.senderId || process.env.AFRICAS_TALKING_SENDER_ID || 'EXPERTHUB';
  }

  get baseUrl() {
    return this.username === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';
  }

  async sendSms(toPhoneE164, message) {
    if (!this.apiKey || this.apiKey === 'replace_me') {
      throw new Error('AFRICAS_TALKING_API_KEY is not configured');
    }
    const params = new URLSearchParams({
      username: this.username,
      to: toPhoneE164,
      message,
      from: this.senderId,
    });
    const res = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        apiKey: this.apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(`Africa's Talking SMS error (${res.status}): ${JSON.stringify(data)}`);
    }
    return { provider: this.providerCode, data };
  }

  async healthCheck() {
    return {
      provider: this.providerCode,
      configured: Boolean(this.apiKey && this.apiKey !== 'replace_me'),
      username: this.username,
    };
  }
}

module.exports = { AfricasTalkingAdapter };
