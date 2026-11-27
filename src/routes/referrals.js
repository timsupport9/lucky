'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError } = require('../lib/errors');

function createReferralsRouter() {
  const router = express.Router();
  const codesByUser = new Map();
  const redemptions = [];

  function ensureCode(userId) {
    const key = String(userId);
    if (!codesByUser.has(key)) {
      const suffix = crypto.createHash('sha256').update(key).digest('hex').slice(0, 6).toUpperCase();
      codesByUser.set(key, `EH-REF-${suffix}`);
    }
    return codesByUser.get(key);
  }

  router.get('/me', requireAuth, (req, res) => {
    const uid = String(req.user.id);
    const code = ensureCode(uid);
    const mine = redemptions.filter((r) => r.referrerId === uid);
    return res.json({
      ok: true,
      code,
      totalReferrals: mine.length,
      rewardsEarned: mine.reduce((sum, r) => sum + (r.rewardAmount || 0), 0),
      redemptions: mine
    });
  });

  router.post('/redeem', requireAuth, (req, res, next) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) return next(new ValidationError('Referral code is required'));

    let referrerId = null;
    for (const [uid, c] of codesByUser.entries()) {
      if (c === code) {
        referrerId = uid;
        break;
      }
    }
    if (!referrerId) {
      return next(new ValidationError('Invalid or unrecognized referral code'));
    }
    if (referrerId === String(req.user.id)) {
      return next(new ValidationError('You cannot redeem your own referral code'));
    }

    const entry = {
      id: `ref_${crypto.randomBytes(5).toString('hex')}`,
      code,
      referrerId,
      referredUserId: String(req.user.id),
      rewardAmount: 250,
      currency: 'KES',
      status: 'credited',
      createdAt: new Date().toISOString()
    };
    redemptions.push(entry);
    return res.status(201).json({ ok: true, redemption: entry });
  });

  return router;
}

module.exports = createReferralsRouter;
