'use strict';

function gradeAssessment(questions = [], submittedAnswers = {}, passingScorePct = 70) {
  let totalPoints = 0;
  let earnedPoints = 0;
  const breakdown = [];

  for (const q of questions) {
    const points = Number(q.points || 1);
    totalPoints += points;
    const given = submittedAnswers[q.id];
    const expected = q.correctAnswer;
    const isCorrect =
      given !== undefined &&
      expected !== undefined &&
      String(given).trim().toLowerCase() === String(expected).trim().toLowerCase();

    if (isCorrect) earnedPoints += points;
    breakdown.push({
      questionId: q.id,
      correct: isCorrect,
      pointsAwarded: isCorrect ? points : 0,
      maxPoints: points
    });
  }

  const scorePct = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 10000) / 100 : 100;
  const passed = scorePct >= Number(passingScorePct);

  return {
    earnedPoints,
    totalPoints,
    scorePct,
    passingScorePct,
    passed,
    breakdown
  };
}

module.exports = { gradeAssessment };
