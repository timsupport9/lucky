'use strict';

const crypto = require('crypto');
const { ValidationError, ConflictError, NotFoundError } = require('./errors');

class ReferralAttributionEngine {
  constructor({ rewardAmount = 500, currency = 'KES', maxRewardsPerReferrer = 25 } = {}) {
    this.rewardAmount = Number(rewardAmount) || 500;
    this.currency = String(currency || 'KES').toUpperCase();
    this.maxRewardsPerReferrer = Number(maxRewardsPerReferrer) || 25;
    this.codesByUser = new Map();
    this.userByCode = new Map();
    this.attributionsByReferee = new Map();
  }

  getOrCreateCode(userId) {
    const uid = String(userId);
    if (!uid) throw new ValidationError('userId is required');
    if (this.codesByUser.has(uid)) {
      return this.codesByUser.get(uid);
    }
    const code = `EH-${uid.slice(0, 6).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    this.codesByUser.set(uid, code);
    this.userByCode.set(code, uid);
    return code;
  }

  attributeSignup({ referralCode, refereeId, referrerIp = '', refereeIp = '' }) {
    const cleanCode = String(referralCode || '').trim().toUpperCase();
    const cleanReferee = String(refereeId || '').trim();
    if (!cleanCode || !cleanReferee) {
      throw new ValidationError('referralCode and refereeId are required');
    }

    const referrerId = this.userByCode.get(cleanCode);
    if (!referrerId) {
      throw new NotFoundError('Invalid referral code');
    }

    if (referrerId === cleanReferee) {
      throw new ValidationError('Self-referral is not permitted');
    }

    if (this.attributionsByReferee.has(cleanReferee)) {
      throw new ConflictError('Referee already has an attributed referral');
    }

    const sameIpAbuse = Boolean(referrerIp && refereeIp && referrerIp === refereeIp);
    const existingReferrerCount = Array.from(this.attributionsByReferee.values()).filter(
      (a) => a.referrerId === referrerId && !a.fraudFlagged
    ).length;

    const capExceeded = existingReferrerCount >= this.maxRewardsPerReferrer;
    const fraudFlagged = sameIpAbuse || capExceeded;

    const attr = {
      id: `ref_${crypto.randomBytes(8).toString('hex')}`,
      referrerId,
      refereeId: cleanReferee,
      referralCode: cleanCode,
      stage: 'signed_up',
      rewardAmount: this.rewardAmount,
      currency: this.currency,
      rewardStatus: fraudFlagged ? 'blocked_anti_abuse' : 'pending_qualification',
      fraudFlagged,
      fraudReason: sameIpAbuse ? 'matching_ip_address' : capExceeded ? 'referrer_reward_cap_reached' : null,
      createdAt: new Date().toISOString(),
      unlockedAt: null
    };

    this.attributionsByReferee.set(cleanReferee, attr);
    return attr;
  }

  qualifyFirstBookingOrEnrollment(refereeId) {
    const attr = this.attributionsByReferee.get(String(refereeId));
    if (!attr) throw new NotFoundError('Referral attribution not found for referee');
    attr.stage = 'qualified';
    if (!attr.fraudFlagged && attr.rewardStatus !== 'unlocked') {
      attr.rewardStatus = 'unlocked';
      attr.unlockedAt = new Date().toISOString();
    }
    return attr;
  }

  getSummaryForReferrer(referrerId) {
    const uid = String(referrerId);
    const code = this.getOrCreateCode(uid);
    const items = Array.from(this.attributionsByReferee.values()).filter((a) => a.referrerId === uid);
    const unlockedTotal = items
      .filter((i) => i.rewardStatus === 'unlocked')
      .reduce((sum, i) => sum + i.rewardAmount, 0);

    return {
      referrerId: uid,
      referralCode: code,
      totalReferrals: items.length,
      unlockedRewards: unlockedTotal,
      currency: this.currency,
      attributions: items
    };
  }
}

const referralAttributionEngine = new ReferralAttributionEngine();

module.exports = {
  ReferralAttributionEngine,
  referralAttributionEngine
};
