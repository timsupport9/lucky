'use strict';

const { ValidationError } = require('./errors');

const RATES_TO_KES = {
  KES: 1,
  USD: 129,
  EUR: 140,
  GBP: 163
};

function roundMoney(amount, currency = 'KES') {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    throw new ValidationError('Invalid monetary amount');
  }
  const factor = currency === 'KES' ? 1 : 100;
  return Math.round(num * factor) / factor;
}

function convertAmount(amount, fromCurrency = 'KES', toCurrency = 'KES') {
  const from = String(fromCurrency || 'KES').toUpperCase();
  const to = String(toCurrency || 'KES').toUpperCase();
  if (!RATES_TO_KES[from] || !RATES_TO_KES[to]) {
    throw new ValidationError(`Unsupported currency conversion: ${from} -> ${to}`);
  }
  if (from === to) return roundMoney(amount, to);
  const inKes = Number(amount) * RATES_TO_KES[from];
  return roundMoney(inKes / RATES_TO_KES[to], to);
}

function splitCommission(grossAmount, commissionRate = 0.1, currency = 'KES') {
  const gross = roundMoney(grossAmount, currency);
  const rate = Math.max(0, Math.min(1, Number(commissionRate) || 0));
  const fee = roundMoney(gross * rate, currency);
  const net = roundMoney(gross - fee, currency);
  return { gross, fee, net, commissionRate: rate, currency };
}

module.exports = {
  RATES_TO_KES,
  roundMoney,
  convertAmount,
  splitCommission
};
