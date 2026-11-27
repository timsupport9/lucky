'use strict';

/**
 * Minor-unit integer Money value object (KES/USD/EUR/GBP)
 * Ported from @experthub/shared-kernel Money invariant.
 */
class Money {
  constructor(minorUnits, currency = 'KES') {
    if (!Number.isSafeInteger(minorUnits)) {
      throw new Error(`Money minorUnits must be a safe integer, received ${minorUnits}`);
    }
    this.minorUnits = minorUnits;
    this.currency = currency;
    Object.freeze(this);
  }

  static fromMinorUnits(minorUnits, currency = 'KES') {
    return new Money(minorUnits, currency);
  }

  static fromMajorUnits(majorUnits, currency = 'KES') {
    return new Money(Math.round(Number(majorUnits) * 100), currency);
  }

  static zero(currency = 'KES') {
    return new Money(0, currency);
  }

  toMajorUnits() {
    return Number((this.minorUnits / 100).toFixed(2));
  }

  assertSameCurrency(other) {
    if (!(other instanceof Money) || this.currency !== other.currency) {
      throw new Error(`Currency mismatch: expected ${this.currency}, got ${other && other.currency}`);
    }
  }

  add(other) {
    this.assertSameCurrency(other);
    return new Money(this.minorUnits + other.minorUnits, this.currency);
  }

  subtract(other) {
    this.assertSameCurrency(other);
    return new Money(this.minorUnits - other.minorUnits, this.currency);
  }

  allocateBps(bps) {
    if (!Number.isInteger(bps) || bps < 0 || bps > 10000) {
      throw new Error(`Invalid basis points: ${bps}`);
    }
    const share = Math.round((this.minorUnits * bps) / 10000);
    return {
      allocated: new Money(share, this.currency),
      remainder: new Money(this.minorUnits - share, this.currency),
    };
  }

  toJSON() {
    return {
      minorUnits: this.minorUnits,
      majorUnits: this.toMajorUnits(),
      currency: this.currency,
    };
  }
}

module.exports = { Money };
