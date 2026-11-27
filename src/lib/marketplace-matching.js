'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

class MarketplaceMatchingEngine {
  constructor() {
    this.experts = new Map();
    this.savedSearches = new Map();
    this.alerts = [];
  }

  upsertExpertProfile({
    expertId,
    displayName,
    skills = [],
    languages = ['en'],
    hourlyRate = 2500,
    currency = 'KES',
    ratingAvg = 4.8,
    completedSessions = 10,
    availableSlots = []
  }) {
    if (!expertId || !displayName) {
      throw new ValidationError('expertId and displayName are required');
    }
    const profile = {
      expertId: String(expertId),
      displayName: String(displayName),
      skills: (Array.isArray(skills) ? skills : []).map((s) => String(s).toLowerCase().trim()).filter(Boolean),
      languages: (Array.isArray(languages) ? languages : ['en']).map((l) => String(l).toLowerCase().trim()),
      hourlyRate: Number(hourlyRate) || 0,
      currency: String(currency || 'KES').toUpperCase(),
      ratingAvg: Number(ratingAvg) || 0,
      completedSessions: Number(completedSessions) || 0,
      availableSlots: Array.isArray(availableSlots) ? availableSlots : [],
      updatedAt: new Date().toISOString()
    };
    this.experts.set(profile.expertId, profile);
    return profile;
  }

  matchExperts({
    skills = [],
    language = null,
    maxBudget = null,
    minRating = 0,
    limit = 10
  } = {}) {
    const wantedSkills = (Array.isArray(skills) ? skills : []).map((s) => String(s).toLowerCase().trim()).filter(Boolean);
    const wantedLang = language ? String(language).toLowerCase().trim() : null;
    const budgetCap = maxBudget !== null && maxBudget !== undefined && maxBudget !== '' ? Number(maxBudget) : null;
    const minRate = Number(minRating) || 0;

    const scored = [];
    for (const exp of this.experts.values()) {
      if (exp.ratingAvg < minRate) continue;
      if (budgetCap !== null && exp.hourlyRate > budgetCap) continue;
      if (wantedLang && !exp.languages.includes(wantedLang)) continue;

      const matchedSkills = wantedSkills.filter((ws) => exp.skills.includes(ws));
      const skillScore = wantedSkills.length > 0 ? (matchedSkills.length / wantedSkills.length) * 60 : 30;
      const ratingScore = (Math.min(5, exp.ratingAvg) / 5) * 25;
      const budgetScore = budgetCap && budgetCap > 0 ? Math.max(0, (1 - exp.hourlyRate / budgetCap) * 15) : 10;
      const totalScore = Math.round((skillScore + ratingScore + budgetScore) * 100) / 100;

      scored.push({
        expert: exp,
        matchScore: totalScore,
        matchedSkills,
        reasons: [
          matchedSkills.length > 0 ? `Matches skills: ${matchedSkills.join(', ')}` : 'Broad domain coverage',
          `Rating ${exp.ratingAvg.toFixed(1)}/5 across ${exp.completedSessions} sessions`,
          exp.availableSlots.length > 0 ? `${exp.availableSlots.length} open slot(s)` : 'Flexible scheduling'
        ]
      });
    }

    scored.sort((a, b) => b.matchScore - a.matchScore);
    return scored.slice(0, Math.max(1, Number(limit) || 10));
  }

  saveSearchPreset({ userId, label, criteria = {}, notifyOnMatch = true }) {
    if (!userId || !label) {
      throw new ValidationError('userId and label are required');
    }
    const id = `ssp_${crypto.randomBytes(8).toString('hex')}`;
    const preset = {
      id,
      userId: String(userId),
      label: String(label),
      criteria,
      notifyOnMatch: Boolean(notifyOnMatch),
      createdAt: new Date().toISOString()
    };
    this.savedSearches.set(id, preset);
    return preset;
  }

  evaluateAlertsForExpert(expertId) {
    const exp = this.experts.get(String(expertId));
    if (!exp) return [];

    const generated = [];
    for (const preset of this.savedSearches.values()) {
      if (!preset.notifyOnMatch) continue;
      const matches = this.matchExperts({ ...preset.criteria, limit: 20 });
      const hit = matches.find((m) => m.expert.expertId === exp.expertId);
      if (hit) {
        const alert = {
          id: `alrt_${crypto.randomBytes(8).toString('hex')}`,
          userId: preset.userId,
          presetId: preset.id,
          presetLabel: preset.label,
          expertId: exp.expertId,
          expertName: exp.displayName,
          matchScore: hit.matchScore,
          reason: hit.reasons.join(' | '),
          createdAt: new Date().toISOString()
        };
        this.alerts.push(alert);
        generated.push(alert);
      }
    }
    return generated;
  }

  listAlertsForUser(userId) {
    return this.alerts.filter((a) => String(a.userId) === String(userId));
  }
}

const marketplaceMatchingEngine = new MarketplaceMatchingEngine();

module.exports = {
  MarketplaceMatchingEngine,
  marketplaceMatchingEngine
};
