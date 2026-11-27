'use strict';

const { ValidationError, NotFoundError } = require('./errors');

class CourseDripEngine {
  constructor() {
    this.rulesByCourse = new Map();
    this.completionsByUser = new Map();
  }

  setModuleRule({
    courseId,
    moduleId,
    prerequisiteModuleIds = [],
    dripDelayDays = 0,
    releaseAt = null
  }) {
    if (!courseId || !moduleId) {
      throw new ValidationError('courseId and moduleId are required');
    }
    const cid = String(courseId);
    const mid = String(moduleId);
    const courseRules = this.rulesByCourse.get(cid) || new Map();
    const rule = {
      courseId: cid,
      moduleId: mid,
      prerequisiteModuleIds: Array.isArray(prerequisiteModuleIds) ? prerequisiteModuleIds.map(String) : [],
      dripDelayDays: Math.max(0, Number(dripDelayDays) || 0),
      releaseAt: releaseAt || null,
      updatedAt: new Date().toISOString()
    };
    courseRules.set(mid, rule);
    this.rulesByCourse.set(cid, courseRules);
    return rule;
  }

  recordModuleCompletion(userId, courseId, moduleId) {
    const key = `${String(userId)}:${String(courseId)}`;
    const completed = this.completionsByUser.get(key) || new Set();
    completed.add(String(moduleId));
    this.completionsByUser.set(key, completed);
    return Array.from(completed);
  }

  checkModuleAccess({
    userId,
    courseId,
    moduleId,
    enrolledAtIso = new Date().toISOString(),
    nowMs = Date.now()
  }) {
    const cid = String(courseId);
    const mid = String(moduleId);
    const courseRules = this.rulesByCourse.get(cid);
    const rule = courseRules ? courseRules.get(mid) : null;

    if (!rule) {
      return { allowed: true, reasons: [] };
    }

    const reasons = [];

    if (rule.releaseAt && new Date(rule.releaseAt).getTime() > nowMs) {
      reasons.push(`Module scheduled for release at ${rule.releaseAt}`);
    }

    if (rule.dripDelayDays > 0) {
      const unlockMs = new Date(enrolledAtIso).getTime() + rule.dripDelayDays * 86400 * 1000;
      if (unlockMs > nowMs) {
        reasons.push(`Drip lock active until ${new Date(unlockMs).toISOString()}`);
      }
    }

    const key = `${String(userId)}:${cid}`;
    const completedSet = this.completionsByUser.get(key) || new Set();
    const missingPrereqs = rule.prerequisiteModuleIds.filter((p) => !completedSet.has(p));
    if (missingPrereqs.length > 0) {
      reasons.push(`Missing prerequisite modules: ${missingPrereqs.join(', ')}`);
    }

    return {
      allowed: reasons.length === 0,
      reasons,
      missingPrereqs
    };
  }

  listRulesForCourse(courseId) {
    const courseRules = this.rulesByCourse.get(String(courseId));
    return courseRules ? Array.from(courseRules.values()) : [];
  }
}

const courseDripEngine = new CourseDripEngine();

module.exports = {
  CourseDripEngine,
  courseDripEngine
};
