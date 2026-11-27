'use strict';

const express = require('express');
const { requireAuth } = require('../lib/permissions');
const { validateMiddleware } = require('../lib/validators');
const { liveRoomEngine } = require('../lib/live-room-engine');

function createLiveRoomsRouter({ io = null } = {}) {
  const router = express.Router();

  router.post(
    '/',
    requireAuth,
    validateMiddleware({
      body: {
        consultationId: { type: 'string', required: true },
        provider: { type: 'string', default: 'livekit', enum: ['livekit', 'agora', 'daily', 'twilio'] },
        title: { type: 'string', default: 'Live Consultation Session', maxLength: 160 }
      }
    }),
    (req, res, next) => {
      try {
        const room = liveRoomEngine.createOrGetRoom({
          consultationId: req.body.consultationId,
          hostId: req.user.id,
          provider: req.body.provider,
          title: req.body.title
        });
        res.status(201).json({
          ok: true,
          room: {
            ...room,
            participants: Array.from(room.participants)
          }
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post('/:roomId/token', requireAuth, (req, res, next) => {
    try {
      const tokenBundle = liveRoomEngine.mintParticipantToken({
        roomId: req.params.roomId,
        userId: req.user.id,
        userName: req.user.name || req.user.id,
        role: req.user.role || 'participant'
      });
      res.json({ ok: true, ...tokenBundle });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:roomId/whiteboard', requireAuth, (req, res, next) => {
    try {
      const whiteboard = liveRoomEngine.getWhiteboard(req.params.roomId);
      res.json({ ok: true, whiteboard });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/:roomId/whiteboard', requireAuth, (req, res, next) => {
    try {
      const whiteboard = liveRoomEngine.updateWhiteboard(req.params.roomId, {
        actorId: req.user.id,
        elements: req.body.elements || null,
        appendElement: req.body.appendElement || null,
        sharedNotes: typeof req.body.sharedNotes === 'string' ? req.body.sharedNotes : null
      });
      if (io && typeof io.to === 'function') {
        io.to(req.params.roomId).emit('whiteboard:updated', whiteboard);
      }
      res.json({ ok: true, whiteboard });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:roomId/transcripts',
    requireAuth,
    validateMiddleware({
      body: {
        text: { type: 'string', required: true, minLength: 1, maxLength: 4000 },
        startOffsetSec: { type: 'number', default: 0 },
        endOffsetSec: { type: 'number', default: 0 }
      }
    }),
    (req, res, next) => {
      try {
        const segment = liveRoomEngine.appendTranscriptSegment(req.params.roomId, {
          speakerId: req.user.id,
          speakerName: req.user.name || req.user.id,
          startOffsetSec: req.body.startOffsetSec,
          endOffsetSec: req.body.endOffsetSec,
          text: req.body.text
        });
        res.status(201).json({ ok: true, segment });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/:roomId/recap', requireAuth, (req, res, next) => {
    try {
      const recap = liveRoomEngine.generateRecapSummary(req.params.roomId);
      res.json({ ok: true, recap });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:roomId/end', requireAuth, (req, res, next) => {
    try {
      const result = liveRoomEngine.endRoom(req.params.roomId, req.user.id);
      res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = createLiveRoomsRouter;
