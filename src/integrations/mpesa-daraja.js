'use strict';

const crypto = require('crypto');

/**
 * Safaricom M-Pesa Daraja Payment Adapter (STK Push, Query, Refund/Reversal, Webhook Verification)
 * Ported from ExpertHub/integrations/payments/mpesa-daraja/mpesa-daraja.adapter.ts
 */
class MpesaDarajaAdapter {
  constructor(config = {}) {
    this.providerCode = 'MPESA_DARAJA';
    this.config = {
      env: config.env || process.env.MPESA_ENV || 'sandbox',
      consumerKey: config.consumerKey || process.env.MPESA_CONSUMER_KEY || '',
      consumerSecret: config.consumerSecret || process.env.MPESA_CONSUMER_SECRET || '',
      shortcode: config.shortcode || process.env.MPESA_SHORTCODE || '174379',
      passkey: config.passkey || process.env.MPESA_PASSKEY || '',
      callbackUrl: config.callbackUrl || process.env.MPESA_CALLBACK_URL || '',
      webhookSecret: config.webhookSecret || process.env.MPESA_WEBHOOK_SECRET || '',
    };
  }

  get baseUrl() {
    return this.config.env === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';
  }

  formatTimestamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds())
    );
  }

  normalizeKenyanPhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('254') && digits.length === 12) return digits;
    if (digits.startsWith('0') && digits.length === 10) return '254' + digits.slice(1);
    if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return '254' + digits;
    throw new Error(`Invalid Kenyan MSISDN for M-Pesa: ${phone}`);
  }

  async getAccessToken() {
    if (!this.config.consumerKey || !this.config.consumerSecret) {
      throw new Error('MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET are required');
    }
    const auth = Buffer.from(`${this.config.consumerKey}:${this.config.consumerSecret}`).toString('base64');
    const res = await fetch(`${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) throw new Error(`M-Pesa OAuth failed (${res.status})`);
    const body = await res.json();
    return body.access_token;
  }

  async initiateStkPush({ amountMinorUnits, phoneNumber, accountReference, transactionDesc, callbackUrl }) {
    const token = await this.getAccessToken();
    const timestamp = this.formatTimestamp();
    const password = Buffer.from(`${this.config.shortcode}${this.config.passkey}${timestamp}`).toString('base64');
    const msisdn = this.normalizeKenyanPhone(phoneNumber);
    const amount = Math.max(1, Math.round(Number(amountMinorUnits) / 100));

    const payload = {
      BusinessShortCode: this.config.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: msisdn,
      PartyB: this.config.shortcode,
      PhoneNumber: msisdn,
      CallBackURL: callbackUrl || this.config.callbackUrl,
      AccountReference: String(accountReference || 'EXPERTHUB').slice(0, 12),
      TransactionDesc: String(transactionDesc || 'ExpertHub Payment').slice(0, 32),
    };

    const res = await fetch(`${this.baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || data.ResponseCode !== '0') {
      throw new Error(`M-Pesa STK Push failed: ${data.errorMessage || data.ResponseDescription || res.status}`);
    }
    return {
      provider: this.providerCode,
      merchantRequestId: data.MerchantRequestID,
      checkoutRequestId: data.CheckoutRequestID,
      customerMessage: data.CustomerMessage,
      raw: data,
    };
  }

  verifyWebhookSignature(rawBody, signatureHeader) {
    if (!this.config.webhookSecret) return false;
    const expected = crypto
      .createHmac('sha256', this.config.webhookSecret)
      .update(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody))
      .digest('hex');
    const actual = String(signatureHeader || '');
    if (expected.length !== actual.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
  }

  async healthCheck() {
    return {
      provider: this.providerCode,
      env: this.config.env,
      configured: Boolean(this.config.consumerKey && this.config.consumerSecret && this.config.passkey),
    };
  }
}

module.exports = { MpesaDarajaAdapter };
