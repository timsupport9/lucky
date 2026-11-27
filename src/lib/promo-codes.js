'use strict';

const { ValidationError } = require('./errors');
const { roundMoney } = require('./currency');

class PromoCodeEngine {
  constructor() {
    this.codes = new Map([
      ['WELCOME10', { code: 'WELCOME10', type: 'percent', value: 10, active: true, minAmount: 0 }],
      ['SAVE500', { code: 'SAVE500', type: 'fixed', value: 500, active: true, minAmount: 1000 }]
    ]);
  }

  registerCode({ code, type = 'percent', value = 10, active = true, minAmount = 0 }) {
    const norm = String(code || '').trim().toUpperCase();
    if (!norm) throw new ValidationError('Promo code is required');
    if (!['percent', 'fixed'].includes(type)) {
      throw new ValidationError('Promo discount type must be percent or fixed');
    }
    this.codes.set(norm, {
      code: norm,
      type,
      value: Number(value),
      active: Boolean(active),
      minAmount: Number(minAmount) || 0
    });
    return this.codes.get(norm);
  }

  applyDiscount(rawCode, amount, currency = 'KES') {
    const norm = String(rawCode || '').trim().toUpperCase();
    const promo = this.codes.get(norm);
    const gross = roundMoney(amount, currency);
    if (!(gross > 0)) {
      throw new ValidationError('Order amount must be greater than zero');
    }
    if (!promo || !promo.active) {
      throw new ValidationError('Invalid or inactive promo code');
    }
    if (gross < promo.minAmount) {
      throw new ValidationError(`Minimum order amount for ${promo.code} is ${promo.minAmount} ${currency}`);
    }

    const rawDiscount = promo.type === 'percent'
      ? (gross * promo.value) / 100
      : promo.value;
    const discount = Math.min(gross, roundMoney(rawDiscount, currency));
    const total = roundMoney(Math.max(0, gross - discount), currency);

    return {
      code: promo.code,
      grossAmount: gross,
      discountAmount: discount,
      finalAmount: total,
      currency
    };
  }
}

module.exports = { PromoCodeEngine, promoCodeEngine: new PromoCodeEngine() };
