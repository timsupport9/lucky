'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createSurveysRouter() {
  const router = express.Router();
  const surveys = new Map();
  const responsesBySurvey = new Map(); // surveyId -> Array<{ respondentId, score, answers, submittedAt }>

  surveys.set('srv-nps-default', {
    id: 'srv-nps-default',
    title: 'Platform Experience & NPS Check',
    scaleMax: 10,
    active: true,
    createdAt: '2026-11-01T08:00:00.000Z'
  });

  router.get('/', (_req, res) => {
    return res.json({ ok: true, items: Array.from(surveys.values()) });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const title = String(req.body.title || '').trim();
    const scaleMax = Math.max(5, Math.min(10, Number(req.body.scaleMax || 10)));
    if (!title) return next(new ValidationError('Survey title is required'));

    const id = `srv_${crypto.randomBytes(4).toString('hex')}`;
    const record = {
      id,
      title,
      scaleMax,
      active: true,
      createdBy: String(req.user.id),
      createdAt: new Date().toISOString()
    };
    surveys.set(id, record);
    responsesBySurvey.set(id, []);
    return res.status(201).json({ ok: true, survey: record });
  });

  router.post('/:id/respond', requireAuth, (req, res, next) => {
    const srv = surveys.get(req.params.id);
    if (!srv) return next(new NotFoundError('Survey not found'));

    const score = Number(req.body.score);
    if (!Number.isFinite(score) || score < 0 || score > srv.scaleMax) {
      return next(new ValidationError(`score must be between 0 and ${srv.scaleMax}`));
    }

    const list = responsesBySurvey.get(srv.id) || [];
    const entry = {
      respondentId: String(req.user.id),
      score,
      comment: req.body.comment ? String(req.body.comment).trim() : '',
      submittedAt: new Date().toISOString()
    };
    list.push(entry);
    responsesBySurvey.set(srv.id, list);

    const avgScore = Number((list.reduce((s, r) => s + r.score, 0) / list.length).toFixed(2));
    return res.status(201).json({ ok: true, response: entry, summary: { totalResponses: list.length, avgScore } });
  });

  return router;
}

module.exports = createSurveysRouter;
