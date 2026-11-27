'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError, ForbiddenError } = require('./errors');

class LiveRoomEngine {
  constructor({ signingSecret = process.env.LIVEKIT_API_SECRET || process.env.JWT_SECRET || 'experthub-room-secret' } = {}) {
    this.signingSecret = signingSecret;
    this.rooms = new Map();
    this.whiteboards = new Map();
    this.transcripts = new Map();
  }

  createOrGetRoom({ consultationId, hostId, provider = 'livekit', title = 'ExpertHub Consultation Room' }) {
    if (!consultationId) throw new ValidationError('consultationId is required');
    const existing = Array.from(this.rooms.values()).find((r) => String(r.consultationId) === String(consultationId));
    if (existing) return existing;

    const id = `room_${crypto.randomBytes(8).toString('hex')}`;
    const room = {
      id,
      consultationId: String(consultationId),
      roomName: `eh-consult-${String(consultationId).replace(/[^a-zA-Z0-9_-]/g, '')}`,
      provider,
      title,
      hostId: String(hostId),
      participants: new Set([String(hostId)]),
      status: 'active',
      createdAt: new Date().toISOString()
    };
    this.rooms.set(id, room);
    this.whiteboards.set(id, {
      roomId: id,
      revision: 1,
      elements: [],
      sharedNotes: '# Session Notes\n',
      updatedBy: String(hostId),
      updatedAt: new Date().toISOString()
    });
    this.transcripts.set(id, []);
    return room;
  }

  mintParticipantToken({ roomId, userId, userName = 'Participant', role = 'participant', ttlSeconds = 7200 }) {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundError('Live room not found');

    room.participants.add(String(userId));
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const payload = Buffer.from(
      JSON.stringify({
        sub: String(userId),
        name: userName,
        room: room.roomName,
        roomId: room.id,
        role,
        grants: {
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
          screenShare: true
        },
        iat: now,
        exp: now + ttlSeconds
      })
    ).toString('base64url');

    const signature = crypto
      .createHmac('sha256', this.signingSecret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return {
      roomId: room.id,
      roomName: room.roomName,
      provider: room.provider,
      token: `${header}.${payload}.${signature}`,
      expiresAt: new Date((now + ttlSeconds) * 1000).toISOString(),
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
      ]
    };
  }

  getWhiteboard(roomId) {
    const wb = this.whiteboards.get(roomId);
    if (!wb) throw new NotFoundError('Whiteboard not found for room');
    return wb;
  }

  updateWhiteboard(roomId, { actorId, elements = null, appendElement = null, sharedNotes = null }) {
    const wb = this.getWhiteboard(roomId);
    if (Array.isArray(elements)) {
      wb.elements = elements;
    }
    if (appendElement && typeof appendElement === 'object') {
      wb.elements.push({
        id: appendElement.id || `el_${crypto.randomBytes(6).toString('hex')}`,
        ...appendElement,
        authorId: String(actorId),
        timestamp: new Date().toISOString()
      });
    }
    if (typeof sharedNotes === 'string') {
      wb.sharedNotes = sharedNotes;
    }
    wb.revision += 1;
    wb.updatedBy = String(actorId);
    wb.updatedAt = new Date().toISOString();
    return wb;
  }

  appendTranscriptSegment(roomId, { speakerId, speakerName = 'Speaker', startOffsetSec = 0, endOffsetSec = 0, text }) {
    if (!this.rooms.has(roomId)) throw new NotFoundError('Live room not found');
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new ValidationError('Transcript text is required');

    const seg = {
      id: `seg_${crypto.randomBytes(8).toString('hex')}`,
      roomId,
      speakerId: String(speakerId),
      speakerName,
      startOffsetSec: Number(startOffsetSec) || 0,
      endOffsetSec: Number(endOffsetSec) || 0,
      text: cleanText,
      createdAt: new Date().toISOString()
    };
    this.transcripts.get(roomId).push(seg);
    return seg;
  }

  generateRecapSummary(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundError('Live room not found');
    const segments = this.transcripts.get(roomId) || [];
    const wb = this.whiteboards.get(roomId);

    const actionItems = segments
      .filter((s) => /\b(action|todo|next step|follow up|submit|review|complete)\b/i.test(s.text))
      .map((s) => ({
        speaker: s.speakerName,
        item: s.text,
        atSec: s.startOffsetSec
      }));

    return {
      roomId: room.id,
      consultationId: room.consultationId,
      title: room.title,
      segmentCount: segments.length,
      whiteboardRevision: wb ? wb.revision : 0,
      sharedNotes: wb ? wb.sharedNotes : '',
      actionItems,
      fullTranscript: segments.map((s) => `[${s.speakerName}]: ${s.text}`).join('\n'),
      generatedAt: new Date().toISOString()
    };
  }

  endRoom(roomId, actorId) {
    const room = this.rooms.get(roomId);
    if (!room) throw new NotFoundError('Live room not found');
    if (String(room.hostId) !== String(actorId)) {
      throw new ForbiddenError('Only the room host can end the session');
    }
    room.status = 'ended';
    room.endedAt = new Date().toISOString();
    return {
      room,
      recap: this.generateRecapSummary(roomId)
    };
  }
}

const liveRoomEngine = new LiveRoomEngine();

module.exports = {
  LiveRoomEngine,
  liveRoomEngine
};
