'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError, ConflictError } = require('./errors');

class EscrowLedger {
  constructor() {
    this.holds = new Map();
  }

  createHold({ id = null, payerId, payeeId, amount, currency = 'KES', referenceType, referenceId, holdHours = 72 }) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      throw new ValidationError('Escrow hold amount must be positive');
    }
    const holdId = id || `esc_${crypto.randomBytes(6).toString('hex')}`;
    const now = Date.now();
    const record = {
      id: holdId,
      payerId: String(payerId),
      payeeId: String(payeeId),
      amount: num,
      currency: String(currency || 'KES').toUpperCase(),
      referenceType: String(referenceType || 'consultation'),
      referenceId: String(referenceId || holdId),
      status: 'held',
      createdAt: new Date(now).toISOString(),
      releaseAfter: new Date(now + holdHours * 3600 * 1000).toISOString(),
      settledAt: null
    };
    this.holds.set(holdId, record);
    return record;
  }

  releaseHold(holdId, actorId = 'system') {
    const hold = this.holds.get(holdId);
    if (!hold) throw new NotFoundError('Escrow hold not found');
    if (hold.status !== 'held') {
      throw new ConflictError(`Cannot release escrow hold in status: ${hold.status}`);
    }
    hold.status = 'released';
    hold.settledBy = String(actorId);
    hold.settledAt = new Date().toISOString();
    return hold;
  }

  refundHold(holdId, reason = 'cancelled', actorId = 'system') {
    const hold = this.holds.get(holdId);
    if (!hold) throw new NotFoundError('Escrow hold not found');
    if (hold.status !== 'held') {
      throw new ConflictError(`Cannot refund escrow hold in status: ${hold.status}`);
    }
    hold.status = 'refunded';
    hold.refundReason = reason;
    hold.settledBy = String(actorId);
    hold.settledAt = new Date().toISOString();
    return hold;
  }

  getHold(holdId) {
    return this.holds.get(holdId) || null;
  }
}

module.exports = { EscrowLedger, escrowLedger: new EscrowLedger() };
