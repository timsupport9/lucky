'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError, ConflictError } = require('./errors');

function seededShuffle(items, seedStr) {
  const arr = items.slice();
  let hash = crypto.createHash('sha256').update(String(seedStr)).digest();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const idx = hash[i % hash.length] % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[idx];
    arr[idx] = tmp;
  }
  return arr;
}

class RichAssessmentEngine {
  constructor() {
    this.assessments = new Map();
    this.attempts = new Map();
    this.submissions = new Map();
  }

  createAssessment({
    authorId,
    title,
    courseId = null,
    timeLimitMinutes = 30,
    maxAttempts = 2,
    drawCount = null,
    passScorePercent = 70,
    questions = [],
    rubric = []
  }) {
    if (!title) throw new ValidationError('Assessment title is required');
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new ValidationError('At least one question is required');
    }

    const id = `asm_${crypto.randomBytes(8).toString('hex')}`;
    const normalizedQuestions = questions.map((q, idx) => ({
      id: q.id || `q_${idx + 1}`,
      type: q.type || 'mcq', // mcq | multi_select | code | short_answer
      prompt: String(q.prompt || ''),
      options: Array.isArray(q.options) ? q.options : [],
      correctAnswer: q.correctAnswer !== undefined ? q.correctAnswer : null,
      expectedKeywords: Array.isArray(q.expectedKeywords) ? q.expectedKeywords : [],
      points: Number(q.points || 10)
    }));

    const record = {
      id,
      authorId: String(authorId),
      title: String(title),
      courseId,
      timeLimitMinutes: Math.max(1, Number(timeLimitMinutes) || 30),
      maxAttempts: Math.max(1, Number(maxAttempts) || 1),
      drawCount: drawCount ? Math.min(normalizedQuestions.length, Math.max(1, Number(drawCount))) : normalizedQuestions.length,
      passScorePercent: Number(passScorePercent) || 70,
      questions: normalizedQuestions,
      rubric: Array.isArray(rubric) ? rubric : [],
      createdAt: new Date().toISOString()
    };

    this.assessments.set(id, record);
    return record;
  }

  startAttempt(assessmentId, userId) {
    const asm = this.assessments.get(assessmentId);
    if (!asm) throw new NotFoundError('Assessment not found');

    const userAttempts = Array.from(this.attempts.values()).filter(
      (a) => a.assessmentId === assessmentId && String(a.userId) === String(userId)
    );
    if (userAttempts.length >= asm.maxAttempts) {
      throw new ConflictError(`Maximum attempts (${asm.maxAttempts}) reached for this assessment`);
    }

    const attemptNumber = userAttempts.length + 1;
    const pool = seededShuffle(asm.questions, `${assessmentId}:${userId}:${attemptNumber}`).slice(0, asm.drawCount);
    const attemptId = `att_${crypto.randomBytes(8).toString('hex')}`;
    const now = Date.now();
    const expiresAt = new Date(now + asm.timeLimitMinutes * 60 * 1000).toISOString();

    const attempt = {
      id: attemptId,
      assessmentId,
      userId: String(userId),
      attemptNumber,
      questionIds: pool.map((q) => q.id),
      startedAt: new Date(now).toISOString(),
      expiresAt,
      status: 'in_progress'
    };
    this.attempts.set(attemptId, attempt);

    return {
      attempt,
      questions: pool.map((q) => ({
        id: q.id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        points: q.points
      }))
    };
  }

  submitAttempt(attemptId, userId, { answers = {}, submittedAtMs = Date.now() } = {}) {
    const attempt = this.attempts.get(attemptId);
    if (!attempt) throw new NotFoundError('Assessment attempt not found');
    if (String(attempt.userId) !== String(userId)) {
      throw new ValidationError('Attempt belongs to a different learner');
    }
    if (attempt.status !== 'in_progress') {
      throw new ConflictError('Attempt has already been submitted');
    }
    if (submittedAtMs > new Date(attempt.expiresAt).getTime() + 15000) {
      attempt.status = 'expired';
      throw new ConflictError('Time limit exceeded for this assessment attempt');
    }

    const asm = this.assessments.get(attempt.assessmentId);
    let earnedPoints = 0;
    let totalPoints = 0;
    let requiresManualReview = false;

    for (const qId of attempt.questionIds) {
      const q = asm.questions.find((item) => item.id === qId);
      if (!q) continue;
      totalPoints += q.points;
      const given = answers[qId];

      if (q.type === 'mcq') {
        if (given !== undefined && String(given) === String(q.correctAnswer)) {
          earnedPoints += q.points;
        }
      } else if (q.type === 'multi_select' && Array.isArray(q.correctAnswer) && Array.isArray(given)) {
        const expectedSet = new Set(q.correctAnswer.map(String));
        const givenSet = new Set(given.map(String));
        if (expectedSet.size === givenSet.size && [...expectedSet].every((x) => givenSet.has(x))) {
          earnedPoints += q.points;
        }
      } else if (q.type === 'code' || q.type === 'short_answer') {
        if (q.expectedKeywords.length > 0 && typeof given === 'string') {
          const lower = given.toLowerCase();
          const matched = q.expectedKeywords.filter((kw) => lower.includes(String(kw).toLowerCase())).length;
          earnedPoints += Math.round((matched / q.expectedKeywords.length) * q.points);
        } else {
          requiresManualReview = true;
        }
      }
    }

    const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 10000) / 100 : 0;
    attempt.status = requiresManualReview ? 'pending_grading' : 'graded';

    const submission = {
      id: `sub_${crypto.randomBytes(8).toString('hex')}`,
      attemptId,
      assessmentId: asm.id,
      userId: String(userId),
      attemptNumber: attempt.attemptNumber,
      answers,
      earnedPoints,
      totalPoints,
      scorePercent,
      passed: !requiresManualReview && scorePercent >= asm.passScorePercent,
      status: attempt.status,
      rubricScores: [],
      submittedAt: new Date(submittedAtMs).toISOString()
    };

    this.submissions.set(submission.id, submission);
    return submission;
  }

  gradeWithRubric(submissionId, { graderId, rubricScores = [] }) {
    const sub = this.submissions.get(submissionId);
    if (!sub) throw new NotFoundError('Submission not found');
    const asm = this.assessments.get(sub.assessmentId);

    const extraPoints = rubricScores.reduce((sum, r) => sum + (Number(r.pointsAwarded) || 0), 0);
    sub.rubricScores = rubricScores;
    sub.earnedPoints = Math.min(sub.totalPoints, sub.earnedPoints + extraPoints);
    sub.scorePercent = sub.totalPoints > 0 ? Math.round((sub.earnedPoints / sub.totalPoints) * 10000) / 100 : 0;
    sub.passed = sub.scorePercent >= asm.passScorePercent;
    sub.status = 'graded';
    sub.gradedBy = String(graderId);
    sub.gradedAt = new Date().toISOString();
    return sub;
  }
}

const richAssessmentEngine = new RichAssessmentEngine();

module.exports = {
  RichAssessmentEngine,
  richAssessmentEngine
};
