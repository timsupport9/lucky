'use strict';

class StreaksAndBadgesEngine {
  constructor() {
    this.userStates = new Map();
  }

  getState(userId) {
    const uid = String(userId);
    if (!this.userStates.has(uid)) {
      this.userStates.set(uid, {
        userId: uid,
        currentStreakDays: 0,
        longestStreakDays: 0,
        lastActiveDate: null,
        points: 0,
        badges: []
      });
    }
    return this.userStates.get(uid);
  }

  recordActivity(userId, { activityDate = null, pointsDelta = 10 } = {}) {
    const state = this.getState(userId);
    const dayStr = activityDate
      ? String(activityDate).slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    if (state.lastActiveDate !== dayStr) {
      if (state.lastActiveDate) {
        const prevMs = Date.parse(`${state.lastActiveDate}T00:00:00Z`);
        const curMs = Date.parse(`${dayStr}T00:00:00Z`);
        const diffDays = Math.round((curMs - prevMs) / 86400000);
        if (diffDays === 1) {
          state.currentStreakDays += 1;
        } else if (diffDays > 1) {
          state.currentStreakDays = 1;
        }
      } else {
        state.currentStreakDays = 1;
      }
      state.lastActiveDate = dayStr;
      state.longestStreakDays = Math.max(state.longestStreakDays, state.currentStreakDays);
    }

    state.points += Math.max(0, Number(pointsDelta) || 0);
    this._evaluateBadges(state);
    return state;
  }

  _evaluateBadges(state) {
    const unlocked = new Set(state.badges.map((b) => b.code));
    const candidates = [
      { code: 'FIRST_STEP', name: 'First Milestone', cond: state.points >= 10 },
      { code: 'STREAK_3', name: '3-Day Momentum', cond: state.currentStreakDays >= 3 },
      { code: 'STREAK_7', name: '7-Day Consistency', cond: state.currentStreakDays >= 7 },
      { code: 'POINTS_100', name: 'Century Scholar', cond: state.points >= 100 }
    ];
    for (const c of candidates) {
      if (c.cond && !unlocked.has(c.code)) {
        state.badges.push({ code: c.code, name: c.name, earnedAt: new Date().toISOString() });
      }
    }
  }
}

module.exports = { StreaksAndBadgesEngine, streaksAndBadgesEngine: new StreaksAndBadgesEngine() };
