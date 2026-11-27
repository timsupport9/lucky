'use strict';

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../lib/permissions');
const { ValidationError, NotFoundError } = require('../lib/errors');

function createRecordingsRouter() {
  const router = express.Router();
  const recordingsBySession = new Map();

  router.get('/session/:sessionId', requireAuth, (req, res) => {
    const items = recordingsBySession.get(String(req.params.sessionId)) || [];
    return res.json({ ok: true, sessionId: String(req.params.sessionId), items });
  });

  router.post('/', requireAuth, (req, res, next) => {
    const sessionId = String(req.body.sessionId || '').trim();
    const playbackUrl = String(req.body.playbackUrl || '').trim();
    const durationSeconds = Math.max(1, Number(req.body.durationSeconds || 60));
    const transcriptSummary = req.body.transcriptSummary ? String(req.body.transcriptSummary).trim() : '';

    if (!sessionId || !playbackUrl) {
      return next(new ValidationError('sessionId and playbackUrl are required'));
    }

    const id = `rec_${crypto.randomBytes(5).toString('hex')}`;
    const record = {
      id,
      sessionId,
      uploadedBy: String(req.user.id),
      playbackUrl,
      durationSeconds,
      transcriptSummary,
      createdAt: new Date().toISOString()
    };

    const key = sessionId;
    if (!recordingsBySession.has(key)) recordingsBySession.set(key, []);
    recordingsBySession.get(key).unshift(record);
    return res.status(201).json({ ok: true, recording: record });
  });

  router.delete('/:id', requireAuth, (req, res, next) => {
    for (const [sid, list] of recordingsBySession.entries()) {
      const idx = list.findIndex((r) => r.id === req.params.id);
      if (idx !== -1) {
        const [removed] = list.splice(idx, 1);
        recordingsBySession.set(sid, list);
        return res.json({ ok: true, deletedId: removed.id });
      }
    }
    return next(new NotFoundError('Recording not found'));
  });

  return router;
}

module.exports = createRecordingsRouter;
