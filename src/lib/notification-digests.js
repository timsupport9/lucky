'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

class NotificationDigestEngine {
  constructor() {
    this.preferences = new Map();
    this.queuedEvents = [];
    this.dispatchedDigests = [];
  }

  setPreferences(userId, {
    frequency = 'daily',
    channels = ['in_app', 'email'],
    quietHoursStart = '22:00',
    quietHoursEnd = '06:00'
  } = {}) {
    const uid = String(userId || '').trim();
    if (!uid) throw new ValidationError('userId is required');
    const allowedFreq = ['instant', 'daily', 'weekly', 'muted'];
    if (!allowedFreq.includes(frequency)) {
      throw new ValidationError(`Invalid digest frequency: ${frequency}`);
    }
    const pref = {
      userId: uid,
      frequency,
      channels: Array.isArray(channels) && channels.length > 0 ? channels : ['in_app'],
      quietHoursStart,
      quietHoursEnd,
      updatedAt: new Date().toISOString()
    };
    this.preferences.set(uid, pref);
    return pref;
  }

  getPreferences(userId) {
    return (
      this.preferences.get(String(userId)) || {
        userId: String(userId),
        frequency: 'daily',
        channels: ['in_app', 'email'],
        quietHoursStart: '22:00',
        quietHoursEnd: '06:00'
      }
    );
  }

  enqueueEvent({ userId, category = 'general', title, body, priority = 'normal' }) {
    if (!userId || !title) {
      throw new ValidationError('userId and title are required for notification event');
    }
    const ev = {
      id: `ntf_${crypto.randomBytes(8).toString('hex')}`,
      userId: String(userId),
      category: String(category),
      title: String(title),
      body: String(body || ''),
      priority,
      status: 'queued',
      createdAt: new Date().toISOString()
    };
    this.queuedEvents.push(ev);
    return ev;
  }

  flushDigestForUser(userId, { frequencyFilter = null } = {}) {
    const uid = String(userId);
    const pref = this.getPreferences(uid);
    if (pref.frequency === 'muted') {
      return {
        userId: uid,
        skipped: true,
        reason: 'digest_muted',
        itemCount: 0
      };
    }
    if (frequencyFilter && pref.frequency !== frequencyFilter) {
      return {
        userId: uid,
        skipped: true,
        reason: 'frequency_mismatch',
        itemCount: 0
      };
    }

    const pending = this.queuedEvents.filter((e) => e.userId === uid && e.status === 'queued');
    pending.forEach((e) => {
      e.status = 'dispatched';
      e.dispatchedAt = new Date().toISOString();
    });

    const digest = {
      id: `dgst_${crypto.randomBytes(8).toString('hex')}`,
      userId: uid,
      frequency: pref.frequency,
      channels: pref.channels,
      itemCount: pending.length,
      items: pending,
      dispatchedAt: new Date().toISOString()
    };
    this.dispatchedDigests.push(digest);
    return digest;
  }

  listDigestsForUser(userId) {
    return this.dispatchedDigests.filter((d) => String(d.userId) === String(userId));
  }
}

const notificationDigestEngine = new NotificationDigestEngine();

module.exports = {
  NotificationDigestEngine,
  notificationDigestEngine
};
