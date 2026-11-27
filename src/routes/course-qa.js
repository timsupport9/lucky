'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createCourseQaRouter() {
  const router = express.Router();
  const questionsByCourse = new Map(); // courseId -> Array<{ id, courseId, authorId, question, answers: [], upvotes: 0, createdAt }>

  function listForCourse(courseId) {
    const key = String(courseId);
    if (!questionsByCourse.has(key)) questionsByCourse.set(key, []);
    return questionsByCourse.get(key);
  }

  router.get('/:courseId/questions', (req, res) => {
    const items = listForCourse(req.params.courseId);
    return res.json({ ok: true, courseId: String(req.params.courseId), items });
  });

  router.post('/:courseId/questions', requireAuth, (req, res, next) => {
    const question = String(req.body.question || '').trim();
    if (!question) return next(new ValidationError('question text is required'));

    const q = {
      id: `qa_${crypto.randomBytes(5).toString('hex')}`,
      courseId: String(req.params.courseId),
      authorId: String(req.user.id),
      question,
      answers: [],
      upvotes: 0,
      createdAt: new Date().toISOString()
    };
    listForCourse(req.params.courseId).unshift(q);
    return res.status(201).json({ ok: true, item: q });
  });

  router.post('/:courseId/questions/:questionId/answers', requireAuth, (req, res, next) => {
    const answerText = String(req.body.answer || '').trim();
    if (!answerText) return next(new ValidationError('answer text is required'));

    const list = listForCourse(req.params.courseId);
    const q = list.find((item) => item.id === req.params.questionId);
    if (!q) return next(new NotFoundError('Question not found'));

    const ans = {
      id: `ans_${crypto.randomBytes(4).toString('hex')}`,
      authorId: String(req.user.id),
      answer: answerText,
      createdAt: new Date().toISOString()
    };
    q.answers.push(ans);
    return res.status(201).json({ ok: true, answer: ans, question: q });
  });

  router.post('/:courseId/questions/:questionId/upvote', requireAuth, (req, res, next) => {
    const list = listForCourse(req.params.courseId);
    const q = list.find((item) => item.id === req.params.questionId);
    if (!q) return next(new NotFoundError('Question not found'));
    q.upvotes += 1;
    return res.json({ ok: true, questionId: q.id, upvotes: q.upvotes });
  });

  return router;
}

module.exports = createCourseQaRouter;
