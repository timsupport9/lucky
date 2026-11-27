'use strict';

const crypto = require('crypto');

class SessionStore {
  constructor() {
    this.sessions = new Map(); // sessionId -> sessionObj
  }

  createSession({ userId, device = 'Browser', ip = null, ttlMs = 7 * 24 * 3600 * 1000 }) {
    const id = `sess_${crypto.randomBytes(16).toString('hex')}`;
    const now = Date.now();
    const session = {
      id,
      userId: String(userId),
      device,
      ip,
      createdAt: new Date(now).toISOString(),
      lastActiveAt: new Date(now).toISOString(),
      expiresAt: now + ttlMs,
      revoked: false
    };
    this.sessions.set(id, session);
    return session;
  }

  getActiveSession(sessionId) {
    const s = this.sessions.get(sessionId);
    if (!s || s.revoked || Date.now() > s.expiresAt) return null;
    s.lastActiveAt = new Date().toISOString();
    return s;
  }

  listForUser(userId, currentSessionId = null) {
    const uid = String(userId);
    const now = Date.now();
    return Array.from(this.sessions.values())
      .filter((s) => s.userId === uid && !s.revoked && s.expiresAt > now)
      .map((s) => Object.assign({}, s, { current: s.id === currentSessionId }));
  }

  revokeSession(sessionId, userId = null) {
    const s = this.sessions.get(sessionId);
    if (!s) return false;
    if (userId && s.userId !== String(userId)) return false;
    s.revoked = true;
    return true;
  }

  revokeAllForUser(userId, exceptSessionId = null) {
    const uid = String(userId);
    let count = 0;
    for (const s of this.sessions.values()) {
      if (s.userId === uid && s.id !== exceptSessionId && !s.revoked) {
        s.revoked = true;
        count += 1;
      }
    }
    return count;
  }
}

module.exports = new SessionStore();
